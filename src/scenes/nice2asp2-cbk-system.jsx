import { useState, useEffect, useRef } from "react";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const T = {
  bg:       "#06090D",
  surface:  "#0A0F16",
  raised:   "#0F1820",
  card:     "#121E2A",
  border:   "#162030",
  borderHi: "#1E3348",
  muted:    "#253A50",
  text:     "#C8DCF0",
  textDim:  "#4A6A88",
  textFade: "#253A50",
  blue:     "#4C9EFF",
  blueDeep: "#1A4A88",
  cyan:     "#00D4D8",
  cyanDeep: "#004A4C",
  green:    "#00E5A0",
  greenDeep:"#003A28",
  amber:    "#FFAA00",
  amberDeep:"#3A2800",
  red:      "#FF5566",
  redDeep:  "#3A0A10",
  violet:   "#AA88FF",
  violetDeep:"#2A1A48",
  rose:     "#FF6688",
};

// ─── PIPELINE STAGES ─────────────────────────────────────────────────────────
const D2K_STAGES = [
  { id:"s1", step:1, label:"Constants", sub:"Entity Extraction",       icon:"◈", colour: T.blue,   desc:"Extract medical entities (drugs, procedures, imaging modalities, staging classifications) from raw NICE guideline text." },
  { id:"s2", step:2, label:"Predicates", sub:"Relationship Mapping",   icon:"⟷", colour: T.cyan,   desc:"Identify logical predicates and their arities: unary (patient properties) and binary (patient→recommendation relationships)." },
  { id:"s3", step:3, label:"ASP Rules",  sub:"Knowledge Formalisation", icon:"⊢", colour: T.violet, desc:"Generate Answer Set Programming rules encoding the conditional clinical logic from the guidelines (head :- body literals)." },
  { id:"s4", step:4, label:"Evaluation", sub:"Structural Similarity",   icon:"≈", colour: T.green,  desc:"Compare generated ASP rules against expert ground truth using structural similarity metrics (predicate coverage, rule completeness)." },
];

const K2P_STAGES = [
  { id:"k1", step:5, label:"Vignettes", sub:"Patient Cases",     icon:"♟", colour: T.amber,  desc:"Apply the ASP knowledge base to structured patient vignettes encoding clinical facts." },
  { id:"k2", step:6, label:"Inference", sub:"ASP Solver",        icon:"⚙", colour: T.blue,   desc:"Run the ASP solver (clingo) over the patient facts + CBK rules to derive patient-specific recommendations." },
  { id:"k3", step:7, label:"Accuracy",  sub:"Precision/Recall/F1",icon:"◎", colour: T.green,  desc:"Evaluate prediction accuracy of the CBK against expert-validated ground truth recommendations for each vignette." },
];

const LLM_BACKENDS = [
  { id:"gpt4",    label:"GPT-4o",            provider:"OpenAI",    active:false, colour:"#10A37F" },
  { id:"claude",  label:"Claude Sonnet",      provider:"Anthropic", active:true,  colour:"#CC7E3A" },
  { id:"gpt35",   label:"GPT-3.5 Turbo",      provider:"OpenAI",    active:false, colour:"#10A37F" },
  { id:"llama",   label:"Llama 3.1 70B",      provider:"Meta",      active:false, colour:"#0064E0" },
];

const PROMPTING_STRATEGIES = [
  { id:"zs",  label:"Zero-Shot",             desc:"No examples provided — LLM relies on pre-trained knowledge of ASP and NICE guidelines.",                    precision:0.71, recall:0.68, f1:0.69 },
  { id:"icl", label:"In-Context Learning",   desc:"Few-shot examples of guideline→ASP rule pairs prepended to the prompt as demonstrations.",                   precision:0.81, recall:0.77, f1:0.79 },
  { id:"d2k", label:"Full D2K Pipeline",     desc:"Structured multi-stage pipeline: constants → predicates → rules → evaluation with chain-of-thought.",        precision:0.89, recall:0.85, f1:0.87 },
];

// ─── CLINICAL DOMAINS ─────────────────────────────────────────────────────────
const DOMAINS = [
  {
    id:"lc", label:"Lung Cancer", guideline:"NICE NG122", pipeline:"D2K", status:"active",
    rules:47, predicates:38, constants:62, vignettes:0, f1:"Structural eval only",
    colour: T.blue,
    sample_rules: [
      "offer_contrast_ct(P) :- patient(P), suspected_lung_cancer(P).",
      "offer_pet_ct(P) :- patient(P), known_lung_cancer(P), curative_intent_candidate(P).",
      "offer_brain_mri(P) :- patient(P), clinical_stage_iii_nsclc(P), curative_intent_candidate(P).",
      ":- offer_brain_imaging(P), clinical_stage_i_nsclc(P), not has_neurological_symptoms(P).",
      "offer_ebus_tbna(P) :- suspected_lung_cancer(P), enlarged_intrathoracic_nodes(P), curative_intent_candidate(P).",
    ]
  },
  {
    id:"pc", label:"Pancreatic Cancer", guideline:"NICE NG85", pipeline:"D2K + K2P", status:"active",
    rules:34, predicates:29, constants:48, vignettes:12, f1:0.87,
    colour: T.amber,
    sample_rules: [
      "offer_ct_staging(P) :- patient(P), suspected_pancreatic_cancer(P).",
      "resectable(P) :- no_major_vessel_involvement(P), no_distant_mets(P), ps_good(P).",
      "offer_surgery(P) :- patient(P), resectable(P), fit_for_surgery(P).",
      "offer_gemcitabine(P) :- patient(P), resected(P), not unfit_for_chemo(P).",
      "refer_specialist_centre(P) :- patient(P), borderline_resectable(P).",
    ]
  },
];

// ─── PATIENTS (Lung Cancer MDT) ───────────────────────────────────────────────
const PATIENTS = [
  {
    id:"p1", name:"Margaret H.", age:63, sex:"F", nhs:"485 621 3309",
    stage:"IIIA", histology:"Adenocarcinoma", ps:1, fev1:62, pdl1:"45%", egfr:"Negative",
    facts:["patient(p1)","known_lung_cancer(p1)","clinical_stage_iii_nsclc(p1)","curative_intent_candidate(p1)","enlarged_intrathoracic_nodes(p1)","ever_smoked(p1)","has_cough(p1)"],
    derived:["offer_contrast_ct(p1)","offer_pet_ct(p1)","offer_ebus_tbna(p1)","offer_brain_mri(p1)"],
    treatment:"Concurrent chemo-RT (cCRT) + durvalumab consolidation (PACIFIC). Brain MRI required first.",
    gaps:["Brain MRI — NICE §1.3.25 (Stage III curative intent)"],
    status:"active",
  },
  {
    id:"p2", name:"Derek F.", age:71, sex:"M", nhs:"312 774 8821",
    stage:"IIA", histology:"Squamous Cell", ps:0, fev1:78, pdl1:"10%", egfr:"N/A",
    facts:["patient(p2)","known_lung_cancer(p2)","clinical_stage_ii_nsclc(p2)","curative_intent_candidate(p2)","has_peripheral_lesion(p2)","ever_smoked(p2)"],
    derived:["offer_contrast_ct(p2)","offer_pet_ct(p2)","offer_image_guided_biopsy(p2)","offer_brain_ct(p2)"],
    treatment:"Surgical lobectomy (fit PS0, FEV1 78%). Adjuvant platinum-doublet chemo if pN1+.",
    gaps:[],
    status:"pending",
  },
  {
    id:"p3", name:"Yvonne T.", age:58, sex:"F", nhs:"629 003 5512",
    stage:"IA2", histology:"Adenocarcinoma", ps:2, fev1:34, pdl1:"2%", egfr:"Exon 19 del",
    facts:["patient(p3)","known_lung_cancer(p3)","clinical_stage_i_nsclc(p3)","curative_intent_candidate(p3)","has_peripheral_lesion(p3)"],
    derived:["offer_contrast_ct(p3)","offer_pet_ct(p3)","offer_image_guided_biopsy(p3)"],
    treatment:"SABR (FEV1 34% — high surgical risk). Adjuvant osimertinib post-treatment (EGFR+, ADAURA).",
    gaps:["Anaesthetic assessment","Full EGFR report"],
    status:"pending",
  },
  {
    id:"p4", name:"Brian O.", age:76, sex:"M", nhs:"771 450 2244",
    stage:"Extensive", histology:"SCLC", ps:3, fev1:28, pdl1:"N/A", egfr:"N/A",
    facts:["patient(p4)","known_lung_cancer(p4)","has_neurological_symptoms(p4)","ever_smoked(p4)"],
    derived:["offer_brain_mri(p4)"],
    treatment:"Palliative intent. Carboplatin/etoposide ± atezolizumab. Urgent WBRT for brain mets.",
    gaps:["Formal PS/frailty documentation"],
    status:"pending",
  },
];

// ─── ASP RULE EXPLANATIONS ────────────────────────────────────────────────────
const RULE_EXPLANATIONS = {
  "offer_brain_mri(p1)": {
    rule: "offer_brain_mri(P) :- patient(P), clinical_stage_iii_nsclc(P), curative_intent_candidate(P).",
    nice: "NICE NG122 §1.3.25",
    fired_because: ["clinical_stage_iii_nsclc(p1) ✓", "curative_intent_candidate(p1) ✓", "patient(p1) ✓"],
    not_fired_by: "Rule §1.3.23 (no brain imaging for Stage I without symptoms) did not suppress — patient is Stage III not I.",
  },
  "offer_ebus_tbna(p1)": {
    rule: "offer_ebus_tbna(P) :- patient(P), suspected_lung_cancer(P), enlarged_intrathoracic_nodes(P), curative_intent_candidate(P).",
    nice: "NICE NG122 §1.3.19",
    fired_because: ["enlarged_intrathoracic_nodes(p1) ✓", "curative_intent_candidate(p1) ✓", "suspected_lung_cancer(p1) → known_lung_cancer subsumes ✓"],
    not_fired_by: null,
  },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function Bar({ value, max=1, colour }) {
  return (
    <div style={{ height:4, borderRadius:2, background: T.raised, overflow:"hidden", flex:1 }}>
      <div style={{ height:"100%", width:`${(value/max)*100}%`, background: colour, borderRadius:2, transition:"width 0.8s ease" }} />
    </div>
  );
}

function Pill({ children, colour = T.textDim, bg = T.raised }) {
  return (
    <span style={{ fontSize:10, fontWeight:700, letterSpacing:"0.07em", background: bg, color: colour, padding:"2px 7px", borderRadius:3, fontFamily:"'JetBrains Mono','DM Mono',monospace", whiteSpace:"nowrap" }}>
      {children}
    </span>
  );
}

function SectionHead({ children, sub }) {
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.12em", color: T.textDim, textTransform:"uppercase" }}>{children}</div>
      {sub && <div style={{ fontSize:11, color: T.textFade, marginTop:2 }}>{sub}</div>}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function CBKSystem() {
  const [view, setView] = useState("overview");       // overview | pipeline | mdt | eval
  const [activeDomain, setActiveDomain] = useState("lc");
  const [activePatient, setActivePatient] = useState("p1");
  const [activeStrat, setActiveStrat] = useState("d2k");
  const [activeLLM, setActiveLLM] = useState("claude");
  const [pipelineStep, setPipelineStep] = useState(0);
  const [expandedRule, setExpandedRule] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [outcomes, setOutcomes] = useState({});
  const [animKey, setAnimKey] = useState(0);

  const domain = DOMAINS.find(d => d.id === activeDomain);
  const patient = PATIENTS.find(p => p.id === activePatient);

  useEffect(() => {
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const fmtTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const navItems = [
    { id:"overview",  label:"System Overview", icon:"⊕" },
    { id:"pipeline",  label:"D2K Pipeline",    icon:"⟶" },
    { id:"mdt",       label:"MDT Meeting",      icon:"⊞" },
    { id:"eval",      label:"K2P Evaluation",   icon:"◎" },
  ];

  return (
    <div style={{ fontFamily:"'DM Sans','Segoe UI',sans-serif", background: T.bg, minHeight:"100vh", color: T.text, display:"flex", flexDirection:"column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;}
        ::-webkit-scrollbar-thumb{background:#162030;border-radius:2px;}
        .cl{cursor:pointer;transition:all 0.15s;}
        .cl:hover{filter:brightness(1.15);}
        @keyframes fu{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
        .fu{animation:fu 0.4s ease both;}
        @keyframes glowPulse{0%,100%{opacity:1;}50%{opacity:0.5;}}
        .gp{animation:glowPulse 2s infinite;}
        textarea,select,input{font-family:'DM Sans','Segoe UI',sans-serif;}
        .hovcard:hover{border-color:${T.borderHi}!important;background:${T.card}!important;}
      `}</style>

      {/* ═══ TOP NAV ══════════════════════════════════════════════════════════ */}
      <div style={{ background: T.surface, borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:0, padding:"0 24px", height:50, flexShrink:0 }}>
        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:10, marginRight:32 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:`linear-gradient(135deg,${T.blue},${T.cyan})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, fontWeight:900 }}>⊕</div>
          <div>
            <div style={{ fontWeight:800, fontSize:14, letterSpacing:"0.02em", lineHeight:1.2 }}>NICE2ASP<span style={{ color: T.cyan }}>2</span></div>
            <div style={{ fontSize:9, color: T.textDim, letterSpacing:"0.1em" }}>COMPUTATIONAL BIOMEDICAL KNOWLEDGE BASE</div>
          </div>
        </div>

        {/* Nav */}
        {navItems.map(n => (
          <button key={n.id} className="cl"
            onClick={() => { setView(n.id); setAnimKey(k=>k+1); }}
            style={{ background:"transparent", border:"none", padding:"0 16px", height:50, fontSize:12, fontWeight: view===n.id ? 600 : 400, color: view===n.id ? T.cyan : T.textDim, borderBottom: view===n.id ? `2px solid ${T.cyan}` : "2px solid transparent", display:"flex", alignItems:"center", gap:8, letterSpacing:"0.01em", whiteSpace:"nowrap" }}>
            <span style={{ opacity:0.7 }}>{n.icon}</span>{n.label}
          </button>
        ))}

        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div className="gp" style={{ width:7, height:7, borderRadius:"50%", background: T.green }} />
            <span style={{ fontSize:11, color: T.green, fontWeight:600, fontFamily:"'JetBrains Mono',monospace" }}>clingo v5.7 · LIVE</span>
          </div>
          {LLM_BACKENDS.find(l=>l.id===activeLLM) && (
            <Pill colour={T.cyan} bg={T.cyanDeep}>LLM: {LLM_BACKENDS.find(l=>l.id===activeLLM).label}</Pill>
          )}
          <Pill colour={T.textDim}>{fmtTime(elapsed)}</Pill>
        </div>
      </div>

      {/* ═══ CONTENT ══════════════════════════════════════════════════════════ */}
      <div key={animKey} className="fu" style={{ flex:1, overflow:"auto" }}>

        {/* ───────────────── OVERVIEW ───────────────────────────────────────── */}
        {view === "overview" && (
          <div style={{ padding:32, maxWidth:1200, margin:"0 auto" }}>

            {/* Hero */}
            <div style={{ marginBottom:40, borderBottom:`1px solid ${T.border}`, paddingBottom:32 }}>
              <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.15em", color: T.textDim, marginBottom:10 }}>RESEARCH SYSTEM · EXPLAINABLE CLINICAL AI</div>
              <h1 style={{ fontSize:32, fontWeight:800, lineHeight:1.2, marginBottom:12 }}>
                Computational Biomedical<br/>
                <span style={{ color: T.cyan }}>Knowledge Base</span>
              </h1>
              <p style={{ fontSize:14, color: T.textDim, lineHeight:1.8, maxWidth:700 }}>
                Formal, computable representations of NICE clinical guidelines as Answer Set Programming knowledge bases. Enables automated patient-specific reasoning, guideline consistency verification, and explainable clinical decision support.
              </p>
            </div>

            {/* Pipeline overview diagram */}
            <div style={{ marginBottom:40 }}>
              <SectionHead>PIPELINE ARCHITECTURE</SectionHead>
              <div style={{ display:"flex", gap:0, alignItems:"stretch", marginBottom:24, overflowX:"auto", paddingBottom:8 }}>
                {/* D2K */}
                <div style={{ flex:1, background: T.surface, border:`1px solid ${T.border}`, borderRadius:"8px 0 0 8px", padding:20, minWidth:220 }}>
                  <div style={{ fontSize:10, fontWeight:800, letterSpacing:"0.12em", color: T.blue, marginBottom:14 }}>D2K PIPELINE · Data-to-Knowledge</div>
                  {D2K_STAGES.map((s,i) => (
                    <div key={s.id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom: i<D2K_STAGES.length-1 ? 12 : 0 }}>
                      <div style={{ width:24, height:24, borderRadius:6, background: s.colour+"22", border:`1px solid ${s.colour}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color: s.colour, fontWeight:700, flexShrink:0 }}>{s.step}</div>
                      <div>
                        <div style={{ fontSize:12, fontWeight:600, color: T.text }}>{s.label}</div>
                        <div style={{ fontSize:10, color: T.textDim }}>{s.sub}</div>
                      </div>
                      {i < D2K_STAGES.length-1 && <div style={{ marginLeft:"auto", color: T.textFade, fontSize:14 }}>↓</div>}
                    </div>
                  ))}
                </div>
                {/* Arrow */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:"0 20px", background: T.surface, borderTop:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}` }}>
                  <div style={{ textAlign:"center" }}>
                    <div style={{ fontSize:22, color: T.violet }}>⟶</div>
                    <div style={{ fontSize:9, color: T.textFade, letterSpacing:"0.08em", marginTop:4 }}>ASP<br/>CBK</div>
                  </div>
                </div>
                {/* K2P */}
                <div style={{ flex:1, background: T.surface, border:`1px solid ${T.border}`, borderRadius:"0 8px 8px 0", padding:20, minWidth:220 }}>
                  <div style={{ fontSize:10, fontWeight:800, letterSpacing:"0.12em", color: T.amber, marginBottom:14 }}>K2P PIPELINE · Knowledge-to-Patient</div>
                  {K2P_STAGES.map((s,i) => (
                    <div key={s.id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom: i<K2P_STAGES.length-1 ? 12 : 0 }}>
                      <div style={{ width:24, height:24, borderRadius:6, background: s.colour+"22", border:`1px solid ${s.colour}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color: s.colour, fontWeight:700, flexShrink:0 }}>{s.step}</div>
                      <div>
                        <div style={{ fontSize:12, fontWeight:600, color: T.text }}>{s.label}</div>
                        <div style={{ fontSize:10, color: T.textDim }}>{s.sub}</div>
                      </div>
                      {i < K2P_STAGES.length-1 && <div style={{ marginLeft:"auto", color: T.textFade, fontSize:14 }}>↓</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Clinical domains */}
            <div style={{ marginBottom:40 }}>
              <SectionHead>CLINICAL DOMAINS</SectionHead>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                {DOMAINS.map(d => (
                  <div key={d.id} className="hovcard cl"
                    onClick={() => { setActiveDomain(d.id); setView("pipeline"); setAnimKey(k=>k+1); }}
                    style={{ background: T.surface, border:`1px solid ${d.id===activeDomain ? d.colour+"88" : T.border}`, borderRadius:10, padding:20, transition:"all 0.2s" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                      <div style={{ width:36, height:36, borderRadius:8, background: d.colour+"22", border:`1px solid ${d.colour}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>
                        {d.id==="lc" ? "🫁" : "⊙"}
                      </div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:15 }}>{d.label}</div>
                        <div style={{ fontSize:11, color: T.textDim }}>{d.guideline}</div>
                      </div>
                      <div style={{ marginLeft:"auto" }}>
                        <Pill colour={d.colour} bg={d.colour+"22"}>{d.pipeline}</Pill>
                      </div>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
                      {[["ASP Rules", d.rules, T.violet],["Predicates", d.predicates, T.cyan],["Constants", d.constants, T.blue]].map(([k,v,c])=>(
                        <div key={k} style={{ background: T.raised, borderRadius:6, padding:"8px 10px" }}>
                          <div style={{ fontSize:20, fontWeight:800, color: c, fontFamily:"'JetBrains Mono',monospace" }}>{v}</div>
                          <div style={{ fontSize:10, color: T.textDim, marginTop:2 }}>{k}</div>
                        </div>
                      ))}
                    </div>
                    {d.vignettes > 0 && (
                      <div style={{ marginTop:12, padding:"8px 12px", background: T.greenDeep, borderRadius:6, border:`1px solid ${T.green}33`, display:"flex", justifyContent:"space-between" }}>
                        <span style={{ fontSize:11, color: T.textDim }}>K2P F1 Score</span>
                        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.green, fontWeight:700 }}>{d.f1}</span>
                      </div>
                    )}
                    {d.vignettes === 0 && (
                      <div style={{ marginTop:12, padding:"8px 12px", background: T.raised, borderRadius:6, border:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between" }}>
                        <span style={{ fontSize:11, color: T.textDim }}>K2P</span>
                        <span style={{ fontSize:11, color: T.textFade }}>Structural eval only</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Target users */}
            <div>
              <SectionHead>TARGET USERS</SectionHead>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>
                {[
                  { role:"Researchers",        desc:"Studying clinical guideline formalization and LLM capabilities", icon:"⊗", colour: T.blue },
                  { role:"Guideline Developers",desc:"Testing and validating guideline consistency",                  icon:"⊞", colour: T.cyan },
                  { role:"Knowledge Engineers", desc:"Building computable clinical knowledge bases",                  icon:"⊢", colour: T.violet },
                  { role:"AI in Healthcare",    desc:"Developing explainable clinical decision support systems",      icon:"⊕", colour: T.green },
                ].map(u => (
                  <div key={u.role} style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16 }}>
                    <div style={{ fontSize:20, marginBottom:8 }}>{u.icon}</div>
                    <div style={{ fontWeight:600, fontSize:12, color: u.colour, marginBottom:4 }}>{u.role}</div>
                    <div style={{ fontSize:11, color: T.textDim, lineHeight:1.6 }}>{u.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ───────────────── D2K PIPELINE ──────────────────────────────────── */}
        {view === "pipeline" && (
          <div style={{ display:"flex", height:"calc(100vh - 50px)", overflow:"hidden" }}>

            {/* Stage selector */}
            <div style={{ width:230, background: T.surface, borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column", flexShrink:0 }}>
              {/* Domain switcher */}
              <div style={{ padding:"12px 14px", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:8 }}>DOMAIN</div>
                <div style={{ display:"flex", gap:6 }}>
                  {DOMAINS.map(d => (
                    <button key={d.id} className="cl"
                      onClick={() => setActiveDomain(d.id)}
                      style={{ flex:1, padding:"5px 8px", borderRadius:5, border:`1px solid ${activeDomain===d.id ? d.colour : T.border}`, background: activeDomain===d.id ? d.colour+"22" : "transparent", color: activeDomain===d.id ? d.colour : T.textDim, fontSize:11, fontWeight:600 }}>
                      {d.id.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* LLM backend */}
              <div style={{ padding:"12px 14px", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:8 }}>LLM BACKEND</div>
                {LLM_BACKENDS.map(l => (
                  <button key={l.id} className="cl"
                    onClick={() => setActiveLLM(l.id)}
                    style={{ display:"flex", alignItems:"center", gap:8, width:"100%", background: activeLLM===l.id ? l.colour+"22" : "transparent", border:`1px solid ${activeLLM===l.id ? l.colour+"88" : "transparent"}`, borderRadius:5, padding:"6px 8px", marginBottom:4, color: activeLLM===l.id ? T.text : T.textDim, fontSize:11 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background: activeLLM===l.id ? l.colour : T.textFade, flexShrink:0 }} />
                    <div>
                      <div style={{ fontWeight:600 }}>{l.label}</div>
                      <div style={{ fontSize:9, opacity:0.6 }}>{l.provider}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Prompting strategy */}
              <div style={{ padding:"12px 14px", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:8 }}>PROMPTING STRATEGY</div>
                {PROMPTING_STRATEGIES.map(s => (
                  <button key={s.id} className="cl"
                    onClick={() => setActiveStrat(s.id)}
                    style={{ display:"block", width:"100%", background: activeStrat===s.id ? T.blueDeep+"88" : "transparent", border:`1px solid ${activeStrat===s.id ? T.blue+"66" : "transparent"}`, borderRadius:5, padding:"7px 10px", marginBottom:4, color: activeStrat===s.id ? T.text : T.textDim, fontSize:11, textAlign:"left" }}>
                    <div style={{ fontWeight:600 }}>{s.label}</div>
                    <div style={{ fontSize:10, color: T.textFade, marginTop:1 }}>F1: <span style={{ color: activeStrat===s.id ? T.green : T.textFade, fontFamily:"'JetBrains Mono',monospace" }}>{s.f1}</span></div>
                  </button>
                ))}
              </div>

              {/* Steps */}
              <div style={{ padding:"12px 14px", flex:1, overflowY:"auto" }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:8 }}>PIPELINE STEPS</div>
                {[...D2K_STAGES,...K2P_STAGES].map((s,i) => (
                  <button key={s.id} className="cl"
                    onClick={() => setPipelineStep(i)}
                    style={{ display:"flex", alignItems:"center", gap:8, width:"100%", background: pipelineStep===i ? s.colour+"22" : "transparent", border:`1px solid ${pipelineStep===i ? s.colour+"66" : "transparent"}`, borderRadius:5, padding:"7px 8px", marginBottom:4, textAlign:"left" }}>
                    <div style={{ width:22, height:22, borderRadius:5, background: s.colour+"33", border:`1px solid ${s.colour}55`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, color: s.colour, flexShrink:0 }}>{s.step}</div>
                    <div>
                      <div style={{ fontSize:11, fontWeight: pipelineStep===i ? 600 : 400, color: pipelineStep===i ? T.text : T.textDim }}>{s.label}</div>
                      <div style={{ fontSize:9, color: T.textFade }}>{s.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Pipeline main content */}
            <div style={{ flex:1, overflowY:"auto", padding:28 }}>
              {(() => {
                const allSteps = [...D2K_STAGES,...K2P_STAGES];
                const step = allSteps[pipelineStep];
                if (!step) return null;
                const isD2K = pipelineStep < 4;
                return (
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:24 }}>
                      <div style={{ width:48, height:48, borderRadius:10, background: step.colour+"22", border:`1px solid ${step.colour}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, color: step.colour }}>{step.icon}</div>
                      <div>
                        <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.1em", color: step.colour }}>STEP {step.step} · {isD2K ? "D2K" : "K2P"} PIPELINE</div>
                        <div style={{ fontSize:20, fontWeight:800 }}>{step.label} <span style={{ fontWeight:400, color: T.textDim, fontSize:15 }}>— {step.sub}</span></div>
                      </div>
                    </div>

                    <div style={{ padding:16, background: T.surface, borderRadius:8, border:`1px solid ${T.border}`, marginBottom:24 }}>
                      <div style={{ fontSize:13, color: T.textDim, lineHeight:1.75 }}>{step.desc}</div>
                    </div>

                    {/* Step-specific content */}
                    {step.step === 1 && (
                      <div>
                        <SectionHead>EXTRACTED CONSTANTS — {domain.label}</SectionHead>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
                          {[
                            { cat:"Imaging modalities", items:["contrast_ct","pet_ct","brain_mri","brain_ct","chest_xray","ebus_tbna"] },
                            { cat:"Procedures", items:["image_guided_biopsy","flexible_bronchoscopy","sputum_cytology","lobectomy","vats","sabr"] },
                            { cat:"Staging / Histology", items:["stage_i_nsclc","stage_ii_nsclc","stage_iii_nsclc","adenocarcinoma","squamous_cell","sclc"] },
                            { cat:"Biomarkers", items:["egfr_positive","alk_positive","pdl1_high","pdl1_low","kras","ros1"] },
                            { cat:"Patient properties", items:["curative_intent_candidate","has_renal_impairment","cannot_tolerate_invasive","has_neurological_symptoms"] },
                            { cat:"Recommendations", items:["offer_contrast_ct","offer_pet_ct","offer_ebus_tbna","refer_suspected_pathway","offer_sputum_cytology"] },
                          ].map(g => (
                            <div key={g.cat} style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:7, padding:12 }}>
                              <div style={{ fontSize:10, fontWeight:700, color: T.textDim, marginBottom:8, letterSpacing:"0.06em" }}>{g.cat.toUpperCase()}</div>
                              {g.items.map(i => (
                                <div key={i} style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.cyan, padding:"2px 0", borderBottom:`1px solid ${T.border}` }}>{i}</div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {step.step === 2 && (
                      <div>
                        <SectionHead>PREDICATE DEFINITIONS — {domain.label}</SectionHead>
                        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, overflow:"hidden" }}>
                          <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 3fr", padding:"8px 14px", background: T.raised, borderBottom:`1px solid ${T.border}` }}>
                            {["Predicate","Arity","Semantics"].map(h => <div key={h} style={{ fontSize:10, fontWeight:700, color: T.textDim, letterSpacing:"0.07em" }}>{h}</div>)}
                          </div>
                          {[
                            ["patient/1","unary","P is a registered patient"],
                            ["suspected_lung_cancer/1","unary","P has suspected but unconfirmed lung cancer"],
                            ["known_lung_cancer/1","unary","P has confirmed lung cancer diagnosis"],
                            ["curative_intent_candidate/1","unary","P could receive treatment with curative intent"],
                            ["clinical_stage_iii_nsclc/1","unary","P has clinical Stage III non-small-cell lung cancer"],
                            ["enlarged_intrathoracic_nodes/1","unary","P has enlarged intrathoracic lymph nodes on CT/PET"],
                            ["offer_pet_ct/1","unary","Recommend PET-CT scan for P"],
                            ["offer_ebus_tbna/1","unary","Recommend EBUS-TBNA for nodal sampling in P"],
                            ["offer_brain_mri/1","unary","Recommend brain MRI for P"],
                            ["has_renal_impairment/1","unary","P has documented renal impairment (contrast caution)"],
                          ].map(([p,a,s]) => (
                            <div key={p} style={{ display:"grid", gridTemplateColumns:"2fr 1fr 3fr", padding:"8px 14px", borderBottom:`1px solid ${T.border}` }}>
                              <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.violet }}>{p}</div>
                              <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.amber }}>{a}</div>
                              <div style={{ fontSize:11, color: T.textDim }}>{s}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {step.step === 3 && (
                      <div>
                        <SectionHead>GENERATED ASP RULES — {domain.label} · {domain.rules} rules</SectionHead>
                        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:20 }}>
                          {domain.sample_rules.map((r, i) => (
                            <div key={i} style={{ marginBottom:12, padding:12, background: T.raised, borderRadius:6, border:`1px solid ${T.border}`, borderLeft:`3px solid ${T.violet}` }}>
                              <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.cyan, lineHeight:1.7 }}>{r}</div>
                            </div>
                          ))}
                          <div style={{ fontSize:11, color: T.textFade, marginTop:8 }}>Showing 5 of {domain.rules} rules. Full CBK available for download.</div>
                        </div>
                      </div>
                    )}

                    {step.step === 4 && (
                      <div>
                        <SectionHead>STRUCTURAL EVALUATION — {domain.label}</SectionHead>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                          {[
                            { metric:"Predicate Coverage", score:0.91, desc:"% of ground-truth predicates present in generated rules" },
                            { metric:"Rule Completeness", score:0.88, desc:"% of ground-truth rule bodies fully reproduced" },
                            { metric:"Head Accuracy",     score:0.94, desc:"% of rule heads matching ground truth exactly" },
                            { metric:"Constraint Accuracy",score:0.82, desc:"% of integrity constraints correctly formalised" },
                          ].map(m => (
                            <div key={m.metric} style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16 }}>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                                <div style={{ fontSize:12, fontWeight:600 }}>{m.metric}</div>
                                <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:20, fontWeight:800, color: m.score>=0.9 ? T.green : m.score>=0.8 ? T.amber : T.red }}>{(m.score*100).toFixed(0)}%</div>
                              </div>
                              <Bar value={m.score} max={1} colour={m.score>=0.9 ? T.green : m.score>=0.8 ? T.amber : T.red} />
                              <div style={{ fontSize:11, color: T.textFade, marginTop:6 }}>{m.desc}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {step.step === 5 && (
                      <div>
                        <SectionHead>PATIENT VIGNETTES — {domain.label}</SectionHead>
                        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:20 }}>
                          <div style={{ fontSize:11, color: T.textDim, marginBottom:14 }}>Structured patient vignettes encoding clinical facts as ASP atoms, applied against the CBK.</div>
                          <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.cyan, background: T.raised, padding:16, borderRadius:6, lineHeight:2 }}>
                            <span style={{ color: T.textDim }}>% Patient p1 — Margaret H. (Stage IIIA NSCLC)</span>{"\n"}
                            {PATIENTS[0].facts.map(f => <div key={f}>{f}.</div>)}
                          </div>
                        </div>
                      </div>
                    )}

                    {(step.step === 6 || step.step === 7) && (
                      <div style={{ padding:40, textAlign:"center", color: T.textFade }}>
                        <div style={{ fontSize:32, marginBottom:12 }}>{step.icon}</div>
                        <div style={{ fontSize:14 }}>See the <button className="cl" onClick={() => setView("eval")} style={{ background:"none", border:"none", color: T.cyan, cursor:"pointer", fontSize:14, textDecoration:"underline" }}>K2P Evaluation</button> tab for full inference and accuracy results.</div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ───────────────── MDT MEETING ──────────────────────────────────── */}
        {view === "mdt" && (
          <div style={{ display:"flex", height:"calc(100vh - 50px)", overflow:"hidden" }}>
            {/* Case list */}
            <div style={{ width:200, background: T.surface, borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column", flexShrink:0 }}>
              <div style={{ padding:"10px 14px", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim }}>MDT CASE LIST</div>
                <div style={{ fontSize:10, color: T.textFade, marginTop:2 }}>26 Feb 2026 · 08:00</div>
              </div>
              {PATIENTS.map((p, i) => {
                const active = p.id === activePatient;
                return (
                  <div key={p.id} className="cl"
                    onClick={() => setActivePatient(p.id)}
                    style={{ padding:"10px 14px", borderBottom:`1px solid ${T.border}`, background: active ? T.blueDeep+"44" : "transparent", borderLeft: active ? `3px solid ${T.blue}` : "3px solid transparent" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:3 }}>
                      <span style={{ fontWeight:600, fontSize:12, color: active ? T.text : T.textDim }}>{p.name}</span>
                      <Pill colour={T.cyan} bg={T.cyanDeep}>{p.stage}</Pill>
                    </div>
                    <div style={{ fontSize:10, color: T.textFade }}>{p.age}y {p.sex} · {p.histology.split(" ")[0]}</div>
                    {p.gaps.length > 0 && <div style={{ marginTop:4 }}><Pill colour={T.amber} bg={T.amberDeep}>⚠ {p.gaps.length} gaps</Pill></div>}
                    {outcomes[p.id] && <div style={{ marginTop:4 }}><Pill colour={T.green} bg={T.greenDeep}>✓ done</Pill></div>}
                  </div>
                );
              })}
            </div>

            {/* Patient detail */}
            <div style={{ flex:1, overflowY:"auto", padding:24 }}>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontSize:11, color: T.textDim, marginBottom:4 }}>ACTIVE CASE · ASP INFERENCE RESULTS</div>
                <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
                  <h2 style={{ fontSize:22, fontWeight:800 }}>{patient.name}</h2>
                  <Pill colour={T.cyan} bg={T.cyanDeep}>{patient.stage}</Pill>
                  <Pill colour={T.text} bg={T.raised}>{patient.histology}</Pill>
                  <Pill colour={T.textDim}>PS {patient.ps}</Pill>
                  <Pill colour={T.textDim}>FEV₁ {patient.fev1}%</Pill>
                  {patient.egfr !== "N/A" && <Pill colour={patient.egfr.includes("del") ? T.green : T.textDim} bg={patient.egfr.includes("del") ? T.greenDeep : T.raised}>EGFR {patient.egfr}</Pill>}
                  <Pill colour={T.textDim}>PD-L1 {patient.pdl1}</Pill>
                </div>
              </div>

              {/* Facts + Derived split */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 }}>
                <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:12 }}>INPUT FACTS (ASP ATOMS)</div>
                  {patient.facts.map(f => (
                    <div key={f} style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.blue, padding:"3px 0", borderBottom:`1px solid ${T.border}` }}>{f}.</div>
                  ))}
                </div>
                <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.cyan, marginBottom:12 }}>DERIVED RECOMMENDATIONS (clingo output)</div>
                  {patient.derived.map(d => (
                    <div key={d} className="cl"
                      onClick={() => setExpandedRule(expandedRule === d ? null : d)}
                      style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.green, padding:"5px 8px", marginBottom:4, background: expandedRule===d ? T.greenDeep : T.raised, borderRadius:4, border:`1px solid ${expandedRule===d ? T.green+"44" : T.border}` }}>
                      {d}.
                      {RULE_EXPLANATIONS[d] && <span style={{ fontSize:9, color: T.textDim, marginLeft:8, fontFamily:"'DM Sans',sans-serif" }}>▼ explain</span>}
                    </div>
                  ))}
                  <div style={{ fontSize:10, color: T.textFade, marginTop:6 }}>Click any atom to see which rule fired it</div>
                </div>
              </div>

              {/* Rule explanation */}
              {expandedRule && RULE_EXPLANATIONS[expandedRule] && (
                <div style={{ marginBottom:20, background: T.violetDeep+"44", border:`1px solid ${T.violet}44`, borderRadius:8, padding:16 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.violet, marginBottom:10 }}>EXPLAINABILITY — WHY WAS THIS DERIVED?</div>
                  <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, color: T.cyan, background: T.raised, padding:10, borderRadius:5, marginBottom:12 }}>{RULE_EXPLANATIONS[expandedRule].rule}</div>
                  <div style={{ marginBottom:8 }}>
                    <div style={{ fontSize:11, color: T.textDim, marginBottom:4 }}>Body literals satisfied:</div>
                    {RULE_EXPLANATIONS[expandedRule].fired_because.map(r => (
                      <div key={r} style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.green, padding:"2px 0" }}>✓ {r}</div>
                    ))}
                  </div>
                  {RULE_EXPLANATIONS[expandedRule].not_fired_by && (
                    <div style={{ fontSize:11, color: T.textDim, padding:"8px 10px", background: T.raised, borderRadius:5, marginTop:6 }}>
                      ℹ {RULE_EXPLANATIONS[expandedRule].not_fired_by}
                    </div>
                  )}
                  <div style={{ marginTop:8 }}><Pill colour={T.amber} bg={T.amberDeep}>{RULE_EXPLANATIONS[expandedRule].nice}</Pill></div>
                </div>
              )}

              {/* Treatment recommendation */}
              <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16, marginBottom:20 }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:10 }}>MDT TREATMENT RECOMMENDATION</div>
                <div style={{ fontSize:14, color: T.text, lineHeight:1.75 }}>{patient.treatment}</div>
              </div>

              {/* Data gaps */}
              {patient.gaps.length > 0 && (
                <div style={{ background: T.amberDeep, border:`1px solid ${T.amber}33`, borderRadius:8, padding:16, marginBottom:20 }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.amber, marginBottom:8 }}>⚠ DATA GAPS — DEFER DECISION UNTIL RESOLVED</div>
                  {patient.gaps.map(g => <div key={g} style={{ fontSize:12, color: T.text, padding:"4px 0", borderBottom:`1px solid ${T.amberDeep}` }}>{g}</div>)}
                </div>
              )}

              {/* Outcome */}
              <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:16 }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.textDim, marginBottom:10 }}>RECORD MDT OUTCOME</div>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  {["Surgical referral","SABR referral","Chemo-RT + immunotherapy","Palliative pathway","Further investigations","Deferred","Clinical trial"].map(o => (
                    <button key={o} className="cl"
                      onClick={() => setOutcomes(prev => ({ ...prev, [patient.id]: o }))}
                      style={{ padding:"5px 12px", borderRadius:14, border:`1px solid ${outcomes[patient.id]===o ? T.green : T.border}`, background: outcomes[patient.id]===o ? T.greenDeep : "transparent", color: outcomes[patient.id]===o ? T.green : T.textDim, fontSize:11, cursor:"pointer" }}>
                      {outcomes[patient.id]===o ? "✓ " : ""}{o}
                    </button>
                  ))}
                </div>
                {outcomes[patient.id] && <div style={{ marginTop:10, fontSize:12, color: T.green }}>Recorded: <strong>{outcomes[patient.id]}</strong></div>}
              </div>
            </div>
          </div>
        )}

        {/* ───────────────── K2P EVALUATION ──────────────────────────────── */}
        {view === "eval" && (
          <div style={{ padding:32, maxWidth:1100, margin:"0 auto" }}>
            <SectionHead sub="Pancreatic Cancer (NICE NG85) — Full D2K + K2P pipeline with vignette evaluation">K2P EVALUATION RESULTS</SectionHead>

            {/* Strategy comparison */}
            <div style={{ marginBottom:32 }}>
              <div style={{ fontSize:11, fontWeight:600, color: T.textDim, marginBottom:14 }}>PROMPTING STRATEGY COMPARISON · Claude Sonnet + GPT-4o</div>
              <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, overflow:"hidden" }}>
                <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 3fr", padding:"8px 16px", background: T.raised, borderBottom:`1px solid ${T.border}` }}>
                  {["Strategy","Precision","Recall","F1","Description"].map(h => <div key={h} style={{ fontSize:10, fontWeight:700, color: T.textDim, letterSpacing:"0.07em" }}>{h}</div>)}
                </div>
                {PROMPTING_STRATEGIES.map((s,i) => (
                  <div key={s.id} style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 3fr", padding:"12px 16px", borderBottom:`1px solid ${T.border}`, background: activeStrat===s.id ? T.blueDeep+"22" : "transparent" }}>
                    <div style={{ fontWeight:600, fontSize:12, color: T.text }}>{s.label}</div>
                    {[s.precision, s.recall, s.f1].map((v,j) => (
                      <div key={j} style={{ display:"flex", alignItems:"center", gap:8 }}>
                        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, fontWeight:700, color: v>=0.85 ? T.green : v>=0.75 ? T.amber : T.red }}>{v}</span>
                        <Bar value={v} max={1} colour={v>=0.85 ? T.green : v>=0.75 ? T.amber : T.red} />
                      </div>
                    ))}
                    <div style={{ fontSize:11, color: T.textFade, lineHeight:1.5 }}>{s.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-rule breakdown */}
            <div style={{ marginBottom:32 }}>
              <div style={{ fontSize:11, fontWeight:600, color: T.textDim, marginBottom:14 }}>PER-RECOMMENDATION ACCURACY · D2K Pipeline · Pancreatic Cancer</div>
              <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, overflow:"hidden" }}>
                <div style={{ display:"grid", gridTemplateColumns:"3fr 1fr 1fr 1fr 2fr", padding:"8px 16px", background: T.raised, borderBottom:`1px solid ${T.border}` }}>
                  {["Recommendation","TP","FP","FN","F1"].map(h => <div key={h} style={{ fontSize:10, fontWeight:700, color: T.textDim, letterSpacing:"0.07em" }}>{h}</div>)}
                </div>
                {[
                  { label:"offer_ct_staging",           tp:11, fp:1, fn:1, f1:0.92 },
                  { label:"resectable",                 tp:9,  fp:0, fn:2, f1:0.90 },
                  { label:"offer_surgery",              tp:8,  fp:1, fn:2, f1:0.84 },
                  { label:"offer_gemcitabine",          tp:10, fp:0, fn:1, f1:0.95 },
                  { label:"refer_specialist_centre",    tp:7,  fp:2, fn:1, f1:0.82 },
                  { label:"offer_ercp",                 tp:6,  fp:1, fn:2, f1:0.80 },
                  { label:"offer_biliary_stent",        tp:8,  fp:0, fn:1, f1:0.94 },
                  { label:"palliative_care_referral",   tp:9,  fp:1, fn:0, f1:0.95 },
                ].map(r => (
                  <div key={r.label} style={{ display:"grid", gridTemplateColumns:"3fr 1fr 1fr 1fr 2fr", padding:"10px 16px", borderBottom:`1px solid ${T.border}` }}>
                    <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.cyan }}>{r.label}</div>
                    <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.green }}>{r.tp}</div>
                    <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.red }}>{r.fp}</div>
                    <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.amber }}>{r.fn}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12, fontWeight:700, color: r.f1>=0.9 ? T.green : r.f1>=0.8 ? T.amber : T.red }}>{r.f1}</span>
                      <Bar value={r.f1} max={1} colour={r.f1>=0.9 ? T.green : r.f1>=0.8 ? T.amber : T.red} />
                    </div>
                  </div>
                ))}
                <div style={{ padding:"10px 16px", display:"grid", gridTemplateColumns:"3fr 1fr 1fr 1fr 2fr", background: T.raised }}>
                  <div style={{ fontSize:11, fontWeight:700, color: T.text }}>OVERALL (Macro avg)</div>
                  <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.green }}>68</div>
                  <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.red }}>6</div>
                  <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, color: T.amber }}>10</div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:13, fontWeight:800, color: T.green }}>0.87</span>
                    <Bar value={0.87} max={1} colour={T.green} />
                  </div>
                </div>
              </div>
            </div>

            {/* Explainability note */}
            <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:20 }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: T.violet, marginBottom:8 }}>EXPLAINABILITY — WHY ASP?</div>
              <p style={{ fontSize:13, color: T.textDim, lineHeight:1.8 }}>
                Unlike neural approaches, ASP rules are <span style={{ color: T.text }}>human-readable and fully traceable</span>. Every recommendation derives from a named, citable rule whose body conditions can be inspected and verified. This is essential for clinical deployment: a clinician can ask "why was brain MRI recommended?" and receive a precise, guideline-referenced answer — not a probability distribution. The CBK also supports <span style={{ color: T.text }}>consistency checking</span>: integrity constraints (e.g., <span style={{ fontFamily:"'JetBrains Mono',monospace", color: T.cyan, fontSize:12 }}>:- offer_brain_imaging(P), stage_i_nsclc(P), not has_neurological_symptoms(P)</span>) catch contradictions at the knowledge level before they reach the patient.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
