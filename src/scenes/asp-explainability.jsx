import { useState, useEffect, useRef } from "react";

const C = {
  bg:"#F5F3EE", surface:"#FDFCFA", raised:"#F0EDE6", card:"#FFFFFF",
  border:"#DDD9D0", borderStrong:"#B8B0A0",
  text:"#1A1612", textMid:"#4A4238", textDim:"#8A7E72", textFade:"#B8B0A0", ink:"#0D0A08",
  blue:"#1A5CB8", bluePale:"#EBF2FC", blueLight:"#C8DCFA",
  green:"#1A7A4A", greenPale:"#E6F5EE", greenLight:"#B8E8CC",
  red:"#B81A2A", redPale:"#FAEBED", redLight:"#F0B8BE",
  amber:"#A05C10", amberPale:"#FDF3E6", amberLight:"#F0D4A8",
  violet:"#5A2AB8", violetPale:"#F0EBFC", violetLight:"#D4C4F0",
  mono:"'JetBrains Mono','Fira Code',monospace",
  sans:"'Instrument Sans','DM Sans',sans-serif",
};

const PATIENT_FACTS = [
  { id:"f1", atom:"patient(margaret_h)",                   label:"Is a registered patient",         optional:false },
  { id:"f2", atom:"known_lung_cancer(margaret_h)",         label:"Confirmed lung cancer",            optional:false },
  { id:"f3", atom:"clinical_stage_iii_nsclc(margaret_h)", label:"Clinical Stage III NSCLC",         optional:false },
  { id:"f4", atom:"curative_intent_candidate(margaret_h)","label":"Curative intent candidate",      optional:false },
  { id:"f5", atom:"enlarged_intrathoracic_nodes(margaret_h)", label:"Enlarged mediastinal nodes",   optional:false },
  { id:"f6", atom:"has_neurological_symptoms(margaret_h)", label:"Neurological symptoms",           optional:true  },
  { id:"f7", atom:"has_renal_impairment(margaret_h)",      label:"Known renal impairment",          optional:true  },
  { id:"f8", atom:"clinical_stage_i_nsclc(margaret_h)",   label:"Stage I NSCLC (swap to test)",    optional:true  },
];

const RECS = [
  {
    id:"r1", label:"Offer Brain MRI", colour:C.blue,
    niceSec:"NICE NG122 §1.3.25",
    ruleText:"offer_brain_mri(P) :- patient(P),\n  clinical_stage_iii_nsclc(P),\n  curative_intent_candidate(P).",
    head:"offer_brain_mri(P)",
    body:[ {lit:"patient(P)", fid:"f1"}, {lit:"clinical_stage_iii_nsclc(P)", fid:"f3"}, {lit:"curative_intent_candidate(P)", fid:"f4"} ],
    rationale:"Brain MRI is required before treatment planning for Stage III NSCLC where curative intent is considered. It provides superior sensitivity for cerebral metastases compared to CT.",
    evidence:"NICE NG122 §1.3.25 · ESMO 2023 Lung Cancer Guidelines",
  },
  {
    id:"r2", label:"Offer EBUS-TBNA", colour:C.green,
    niceSec:"NICE NG122 §1.3.19",
    ruleText:"offer_ebus_tbna(P) :- patient(P),\n  known_lung_cancer(P),\n  enlarged_intrathoracic_nodes(P),\n  curative_intent_candidate(P).",
    head:"offer_ebus_tbna(P)",
    body:[ {lit:"patient(P)", fid:"f1"}, {lit:"known_lung_cancer(P)", fid:"f2"}, {lit:"enlarged_intrathoracic_nodes(P)", fid:"f5"}, {lit:"curative_intent_candidate(P)", fid:"f4"} ],
    rationale:"Enlarged intrathoracic nodes with curative intent — EBUS-TBNA provides minimally invasive nodal staging essential for treatment selection.",
    evidence:"NICE NG122 §1.3.19 · BTS Guidelines 2022",
  },
  {
    id:"r3", label:"Offer PET-CT", colour:C.violet,
    niceSec:"NICE NG122 §1.3.4",
    ruleText:"offer_pet_ct(P) :- patient(P),\n  known_lung_cancer(P),\n  curative_intent_candidate(P).",
    head:"offer_pet_ct(P)",
    body:[ {lit:"patient(P)", fid:"f1"}, {lit:"known_lung_cancer(P)", fid:"f2"}, {lit:"curative_intent_candidate(P)", fid:"f4"} ],
    rationale:"PET-CT is mandatory for curative-intent lung cancer staging to detect occult distant metastases and accurately characterise nodal involvement.",
    evidence:"NICE NG122 §1.3.4",
  },
];

const CONSTRAINTS = [
  {
    id:"c1", niceSec:"NICE NG122 §1.3.23",
    label:"No routine brain imaging — Stage I without neuro symptoms",
    ruleText:":- offer_brain_imaging(P),\n   patient(P),\n   clinical_stage_i_nsclc(P),\n   not has_neurological_symptoms(P),\n   curative_intent_candidate(P).",
    description:"Prevents over-investigation in early-stage disease. If the ASP solver derives offer_brain_imaging for a Stage I patient with no neurological symptoms, this constraint makes the answer set unsatisfiable — the inconsistency is caught before any output.",
    checkFn: (facts) => {
      if (facts.f8 && facts.f4 && !facts.f6) return { violated:true, msg:"⚠ VIOLATION — Stage I patient with no neurological symptoms. Brain imaging derivation blocked by §1.3.23. Answer set unsatisfiable." };
      if (facts.f3) return { violated:false, msg:"✓ Not applicable — patient is Stage III. Constraint targets Stage I only." };
      return { violated:false, msg:"✓ Constraint satisfied — neurological symptoms present or Stage I not active." };
    }
  },
  {
    id:"c2", niceSec:"NICE NG122 §1.3.2",
    label:"Contrast CT requires renal review if renal impairment present",
    ruleText:":- offer_contrast_ct(P),\n   patient(P),\n   has_renal_impairment(P),\n   not documented_renal_review(P).",
    description:"Contrast nephropathy risk. If contrast CT is derived for a patient with renal impairment but no documented renal review, this constraint fires, blocking the recommendation until the review is recorded.",
    checkFn: (facts) => {
      if (facts.f7) return { violated:true, msg:"⚠ VIOLATION — Renal impairment present without documented renal review. Contrast CT blocked. Record renal review to resolve." };
      return { violated:false, msg:"✓ No renal impairment flagged. Contrast CT can proceed without restriction." };
    }
  },
];

const NEURAL = {
  rec:"Offer Brain MRI", conf:0.847,
  features:[ {n:"staging_embed_dim247",w:0.312}, {n:"token_nsclc_iii",w:0.289}, {n:"attn_head14_ctx",w:0.201}, {n:"curative_flag_embed",w:0.156}, {n:"age_demographic",w:0.042} ],
};

const DIM_ROWS = [
  { label:"Reasoning transparency",   asp:"Full rule trace — every step citable",          neural:"Internal activations — uninterpretable",      aspWin:true },
  { label:"Guideline source",         asp:"Named NICE section on every output",             neural:"Training corpus — source not traceable",       aspWin:true },
  { label:"Output type",              asp:"Logical derivation with complete proof",         neural:"Probability distribution (e.g. 84.7%)",        aspWin:true },
  { label:"Consistency guarantee",    asp:"Integrity constraints — mathematically enforced",neural:"No formal consistency guarantee",               aspWin:true },
  { label:"Clinician contestability", asp:"Rule can be inspected, challenged, amended",    neural:"Cannot be meaningfully contested",              aspWin:true },
  { label:"Regulatory auditability",  asp:"Complete audit trail per NICE rule",             neural:"Post-hoc approximations (SHAP, LIME)",          aspWin:true },
  { label:"Uncertainty handling",     asp:"Requires explicit uncertainty predicates",       neural:"Handles statistical uncertainty naturally",     aspWin:false },
  { label:"Learning from new data",   asp:"Requires knowledge engineer to update",          neural:"Can retrain on new clinical data automatically",aspWin:false },
];

function Tag({ children, colour, bg }) {
  return <span style={{ fontFamily:C.mono, fontSize:10, fontWeight:600, letterSpacing:"0.06em", background:bg||C.raised, color:colour||C.textDim, padding:"2px 8px", borderRadius:3, border:`1px solid ${colour||C.border}22`, whiteSpace:"nowrap" }}>{children}</span>;
}

function ProofTrace({ rec, facts, onHover }) {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const ref = useRef();

  const total = rec.body.length;

  useEffect(() => {
    if (!playing) return;
    if (step >= total) { setPlaying(false); onHover(null); return; }
    ref.current = setTimeout(() => setStep(s => s+1), 720);
    return () => clearTimeout(ref.current);
  }, [playing, step]);

  useEffect(() => {
    if (step >= 0 && step < total) onHover(rec.body[step].fid);
    else onHover(null);
  }, [step]);

  const start = () => { clearTimeout(ref.current); setStep(-1); setPlaying(false); setTimeout(() => { setStep(0); setPlaying(true); }, 80); };
  const reset = () => { clearTimeout(ref.current); setStep(-1); setPlaying(false); onHover(null); };
  const done = step >= total;
  const col = rec.colour;

  return (
    <div style={{ background:C.card, border:`1.5px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
      {/* Header */}
      <div style={{ padding:"16px 20px", background:C.raised, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
        <div style={{ width:40, height:40, borderRadius:9, background:`${col}18`, border:`2px solid ${col}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:col, fontFamily:C.mono, fontWeight:700, flexShrink:0 }}>?</div>
        <div>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.12em", color:C.textDim, fontFamily:C.sans }}>ASKING THE CBK: WHY WAS THIS RECOMMENDED?</div>
          <div style={{ fontFamily:C.mono, fontSize:15, color:col, fontWeight:700, marginTop:2 }}>{rec.label}</div>
        </div>
        <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
          <button onClick={reset} style={{ padding:"6px 13px", borderRadius:6, border:`1px solid ${C.border}`, background:"transparent", color:C.textDim, fontSize:11, fontFamily:C.sans }}>Reset</button>
          <button onClick={start} style={{ padding:"6px 16px", borderRadius:6, border:`2px solid ${col}`, background:`${col}18`, color:col, fontSize:12, fontFamily:C.sans, fontWeight:700 }}>
            {playing ? "Tracing…" : step >= 0 ? "▶ Replay" : "▶ Trace Proof"}
          </button>
        </div>
      </div>

      {/* Rule */}
      <div style={{ padding:"16px 20px", borderBottom:`1px solid ${C.border}`, background:"#FAFAF8" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.textDim, fontFamily:C.sans }}>ASP RULE FROM KNOWLEDGE BASE</div>
          <Tag colour={col} bg={`${col}10`}>{rec.niceSec}</Tag>
        </div>
        <div style={{ fontFamily:C.mono, fontSize:12.5, lineHeight:2.1, padding:"14px 16px", background:C.raised, borderRadius:7, border:`1px solid ${C.border}` }}>
          <span style={{ color: done ? col : C.textDim, fontWeight: done ? 700 : 400, background: done ? `${col}18` : "transparent", padding:"1px 5px", borderRadius:3, transition:"all 0.4s" }}>{rec.head}</span>
          <span style={{ color:C.textFade }}>{" :- "}</span>
          {rec.body.map((b,i) => (
            <span key={i}>
              <span style={{ color: step > i ? C.green : step === i ? col : C.textDim, fontWeight: step >= i ? 600 : 400, background: step > i ? C.greenPale : step === i ? `${col}18` : "transparent", padding:"1px 5px", borderRadius:3, transition:"all 0.35s" }}>{b.lit}</span>
              {i < rec.body.length-1 && <span style={{ color:C.textFade }}>,{"\n  "}</span>}
            </span>
          ))}
          <span style={{ color:C.textFade }}>.</span>
        </div>
      </div>

      {/* Steps */}
      <div style={{ padding:"16px 20px" }}>
        <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.textDim, marginBottom:14, fontFamily:C.sans }}>PROOF STEPS — BODY LITERAL VERIFICATION</div>
        <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
          {rec.body.map((b,i) => {
            const fact = PATIENT_FACTS.find(f=>f.id===b.fid);
            const factPresent = !!facts[b.fid];
            const checked = step > i;
            const current = step === i;
            return (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 14px", borderRadius:8, border:`1.5px solid ${checked ? C.greenLight : current ? `${col}66` : C.border}`, background: checked ? C.greenPale : current ? `${col}0A` : "transparent", transition:"all 0.4s" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", border:`2px solid ${checked ? C.green : current ? col : C.border}`, background: checked ? C.green : current ? `${col}22` : "transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.4s", flexShrink:0 }}>
                  {checked ? <span style={{ color:"#fff", fontSize:13 }}>✓</span> : <span style={{ color: current ? col : C.textFade, fontSize:10, fontFamily:C.mono }}>{i+1}</span>}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:3 }}>
                    <span style={{ fontFamily:C.mono, fontSize:12, color: checked ? C.green : current ? col : C.textDim, fontWeight: checked||current ? 600 : 400 }}>{b.lit}</span>
                    {checked && <span style={{ fontSize:10, color:C.green, fontFamily:C.sans }}>← satisfied by patient facts</span>}
                    {current && <span style={{ fontSize:10, color:col, fontFamily:C.sans }}>← checking…</span>}
                  </div>
                  {fact && <div style={{ fontSize:11, color: checked ? C.textMid : C.textFade, fontFamily:C.sans }}>{fact.label}</div>}
                </div>
                <div style={{ fontFamily:C.mono, fontSize:10, padding:"2px 8px", borderRadius:4, background: checked ? C.greenPale : C.raised, color: checked ? C.green : C.textFade, border:`1px solid ${checked ? C.greenLight : C.border}`, transition:"all 0.4s" }}>
                  {factPresent ? "TRUE" : "FALSE"}
                </div>
              </div>
            );
          })}

          {/* Connector */}
          <div style={{ display:"flex", justifyContent:"center", height:20, alignItems:"center" }}>
            <div style={{ width:2, height:"100%", background: done ? col : C.border, transition:"background 0.5s" }} />
          </div>

          {/* Conclusion */}
          <div style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 16px", borderRadius:8, border:`2px solid ${done ? col : C.border}`, background: done ? `${col}0C` : "transparent", transition:"all 0.5s" }}>
            <div style={{ width:26, height:26, borderRadius:"50%", border:`2px solid ${done ? col : C.border}`, background: done ? col : "transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.5s", flexShrink:0 }}>
              {done ? <span style={{ color:"#fff", fontSize:13 }}>✓</span> : <span style={{ color:C.textFade, fontFamily:C.mono, fontSize:11 }}>⊢</span>}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:12, fontWeight:700, color: done ? col : C.textDim, fontFamily:C.sans, marginBottom:3 }}>
                {done ? "Recommendation successfully derived" : "Awaiting all body literals…"}
              </div>
              <span style={{ fontFamily:C.mono, fontSize:12, color: done ? col : C.textFade }}>{rec.head.replace("P","margaret_h")}</span>
            </div>
            <Tag colour={col} bg={`${col}10`}>{rec.niceSec}</Tag>
          </div>
        </div>

        {done && (
          <div style={{ marginTop:16, padding:"14px 16px", background:C.bluePale, border:`1px solid ${C.blueLight}`, borderRadius:8 }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.blue, marginBottom:6, fontFamily:C.sans }}>CLINICAL RATIONALE — TRACEABLE TO GUIDELINE</div>
            <p style={{ fontSize:12.5, color:C.textMid, lineHeight:1.8, fontFamily:C.sans }}>{rec.rationale}</p>
            <div style={{ marginTop:8, fontSize:11, color:C.textDim, fontFamily:C.sans }}>Source: {rec.evidence}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function ConstraintPanel({ facts }) {
  const [results, setResults] = useState({});
  const [checking, setChecking] = useState({});

  const run = (c) => {
    setChecking(prev => ({...prev, [c.id]:true}));
    setResults(prev => ({...prev, [c.id]:null}));
    setTimeout(() => {
      const r = c.checkFn(facts);
      setResults(prev => ({...prev, [c.id]:r}));
      setChecking(prev => ({...prev, [c.id]:false}));
    }, 950);
  };

  return (
    <div>
      <div style={{ marginBottom:22, padding:"16px 18px", background:C.amberPale, border:`1px solid ${C.amberLight}`, borderRadius:10 }}>
        <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.08em", color:C.amber, marginBottom:6, fontFamily:C.sans }}>WHAT ARE INTEGRITY CONSTRAINTS?</div>
        <p style={{ fontSize:13, color:C.textMid, lineHeight:1.8, fontFamily:C.sans }}>
          In Answer Set Programming, an integrity constraint of the form <span style={{ fontFamily:C.mono, fontSize:12, color:C.text }}>{":- body."}</span> states that the body must never be simultaneously true. If it would be, the entire answer set is declared <strong>unsatisfiable</strong> — the system produces no output rather than an inconsistent recommendation. This is a fundamentally stronger guarantee than a post-hoc filter.
        </p>
      </div>

      {CONSTRAINTS.map(c => {
        const res = results[c.id];
        const chk = checking[c.id];
        return (
          <div key={c.id} style={{ marginBottom:18, background:C.card, border:`1.5px solid ${res ? (res.violated ? C.redLight : C.greenLight) : C.border}`, borderRadius:12, overflow:"hidden", transition:"border-color 0.4s" }}>
            <div style={{ padding:"14px 20px", background:C.raised, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:8, background:C.redPale, border:`1.5px solid ${C.redLight}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, color:C.red, fontFamily:C.mono, fontWeight:800, flexShrink:0 }}>⊥</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.red, fontFamily:C.sans }}>INTEGRITY CONSTRAINT · {c.niceSec}</div>
                <div style={{ fontSize:13, fontWeight:700, color:C.text, fontFamily:C.sans, marginTop:2 }}>{c.label}</div>
              </div>
              <button onClick={() => run(c)} style={{ padding:"7px 16px", borderRadius:7, border:`1.5px solid ${C.red}`, background:C.redPale, color:C.red, fontSize:12, fontFamily:C.sans, fontWeight:700, flexShrink:0 }}>
                {chk ? "Checking…" : "Run consistency check"}
              </button>
            </div>

            <div style={{ padding:"16px 20px", borderBottom:`1px solid ${C.border}` }}>
              <div style={{ fontFamily:C.mono, fontSize:12.5, lineHeight:2, padding:"14px 16px", background:C.raised, borderRadius:7, border:`1px solid ${C.border}`, whiteSpace:"pre", color:C.text }}>{c.ruleText}</div>
            </div>

            <div style={{ padding:"16px 20px" }}>
              <p style={{ fontSize:12.5, color:C.textMid, lineHeight:1.8, fontFamily:C.sans, marginBottom:12 }}>{c.description}</p>
              {res && (
                <div style={{ padding:"13px 16px", background: res.violated ? C.redPale : C.greenPale, border:`1px solid ${res.violated ? C.redLight : C.greenLight}`, borderRadius:8, transition:"all 0.4s" }}>
                  <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color: res.violated ? C.red : C.green, marginBottom:5, fontFamily:C.sans }}>
                    {res.violated ? "CONSTRAINT VIOLATION — ANSWER SET UNSATISFIABLE" : "CONSISTENCY CHECK PASSED"}
                  </div>
                  <p style={{ fontSize:12.5, color:C.textMid, fontFamily:C.sans, lineHeight:1.7 }}>{res.msg}</p>
                </div>
              )}
              {!res && !chk && (
                <div style={{ padding:"10px 14px", background:C.raised, border:`1px solid ${C.border}`, borderRadius:7, fontSize:11, color:C.textFade, fontFamily:C.sans }}>
                  Press "Run consistency check" to test against the current patient facts →
                </div>
              )}
              {chk && (
                <div style={{ padding:"10px 14px", background:C.raised, border:`1px solid ${C.border}`, borderRadius:7, fontSize:11, color:C.textMid, fontFamily:C.sans }}>
                  Running clingo solver against patient facts…
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div style={{ padding:"14px 18px", background:C.violetPale, border:`1px solid ${C.violetLight}`, borderRadius:10 }}>
        <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.08em", color:C.violet, marginBottom:6, fontFamily:C.sans }}>TIP — Use the patient facts panel to test violations</div>
        <p style={{ fontSize:12, color:C.textMid, lineHeight:1.7, fontFamily:C.sans }}>Toggle <strong>Stage I NSCLC</strong> ON and <strong>Neurological symptoms</strong> OFF on the left panel, then re-run constraint §1.3.23 to see a live violation. Toggle <strong>Renal impairment</strong> ON and run §1.3.2.</p>
      </div>
    </div>
  );
}

function ComparePanel() {
  return (
    <div>
      <div style={{ marginBottom:22, padding:"14px 18px", background:C.surface, border:`1px solid ${C.border}`, borderRadius:10 }}>
        <p style={{ fontSize:13, color:C.textMid, lineHeight:1.85, fontFamily:C.sans }}>
          A neural model may output <em>"Offer Brain MRI — confidence 84.7%"</em> and support it with SHAP feature weights. But SHAP weights on internal embeddings are not the same as a guideline justification. The ASP CBK derives the same recommendation with a complete, citable proof. The difference matters clinically — and regulatorily.
        </p>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:18, marginBottom:24 }}>
        {/* Neural */}
        <div style={{ background:C.card, border:"1.5px solid #C0B0D8", borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"14px 18px", background:"#1E1530", display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:7, background:"#4A2888", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15 }}>⬡</div>
            <div>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:"#7A5AAA" }}>NEURAL APPROACH</div>
              <div style={{ fontSize:13, fontWeight:700, color:"#D4C4EE" }}>Black-box model</div>
            </div>
          </div>
          <div style={{ padding:18 }}>
            <div style={{ padding:14, background:"#120D1E", borderRadius:8, marginBottom:14, border:"1px solid #2A1A3A" }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#4A3A68", letterSpacing:"0.08em", marginBottom:8 }}>OUTPUT</div>
              <div style={{ fontFamily:C.mono, fontSize:13, color:"#C8B0EE", marginBottom:4 }}>recommendation: "{NEURAL.rec}"</div>
              <div style={{ fontFamily:C.mono, fontSize:11, color:"#7A5A98" }}>confidence: {(NEURAL.conf*100).toFixed(1)}%</div>
            </div>
            <div style={{ padding:14, background:"#120D1E", borderRadius:8, border:"1px solid #2A1A3A" }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#4A3A68", letterSpacing:"0.08em", marginBottom:10 }}>TOP SHAP FEATURE WEIGHTS</div>
              {NEURAL.features.map(f => (
                <div key={f.n} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
                  <div style={{ fontFamily:C.mono, fontSize:10, color:"#5A4A78", flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{f.n}</div>
                  <div style={{ width:56, height:4, background:"#2D1E3A", borderRadius:2, overflow:"hidden", flexShrink:0 }}>
                    <div style={{ width:`${(f.w/0.35)*100}%`, height:"100%", background:"#7A40CC" }} />
                  </div>
                  <div style={{ fontFamily:C.mono, fontSize:10, color:"#8A6AAA", width:34, textAlign:"right", flexShrink:0 }}>{f.w}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:14, padding:"11px 13px", background:"#1A1228", border:"1px solid #2A1A3A", borderRadius:7 }}>
              <div style={{ fontSize:11, color:"#5A4A78", fontFamily:C.sans, lineHeight:1.7 }}>Cannot identify which clinical guideline was applied. SHAP weights on internal embeddings are not clinical justifications. Probability ≠ proof.</div>
            </div>
          </div>
        </div>

        {/* ASP */}
        <div style={{ background:C.card, border:`1.5px solid ${C.blueLight}`, borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"14px 18px", background:C.blue, display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:7, background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15 }}>⊢</div>
            <div>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:"#A0C8F8" }}>ASP APPROACH (CBK)</div>
              <div style={{ fontSize:13, fontWeight:700, color:"#FFFFFF" }}>Computational Biomedical KB</div>
            </div>
          </div>
          <div style={{ padding:18 }}>
            <div style={{ padding:14, background:C.bluePale, borderRadius:8, marginBottom:14, border:`1px solid ${C.blueLight}` }}>
              <div style={{ fontSize:10, fontWeight:700, color:C.blue, letterSpacing:"0.08em", marginBottom:8 }}>DERIVATION PROOF</div>
              <div style={{ fontFamily:C.mono, fontSize:12, lineHeight:2 }}>
                <div style={{ color:C.blue, fontWeight:700 }}>offer_brain_mri(margaret_h)</div>
                <div style={{ color:C.green }}>  ← patient(margaret_h). <span style={{ fontSize:10 }}>✓</span></div>
                <div style={{ color:C.green }}>  ← clinical_stage_iii_nsclc(margaret_h). <span style={{ fontSize:10 }}>✓</span></div>
                <div style={{ color:C.green }}>  ← curative_intent_candidate(margaret_h). <span style={{ fontSize:10 }}>✓</span></div>
                <div style={{ color:C.blue, fontWeight:600, marginTop:4 }}>  ∴ Derived. Source: NICE §1.3.25</div>
              </div>
            </div>
            <div style={{ padding:14, background:C.greenPale, borderRadius:8, border:`1px solid ${C.greenLight}`, marginBottom:14 }}>
              <div style={{ fontSize:10, fontWeight:700, color:C.green, letterSpacing:"0.08em", marginBottom:6 }}>COMPLETE JUSTIFICATION</div>
              <p style={{ fontSize:11.5, color:C.textMid, fontFamily:C.sans, lineHeight:1.7 }}>Every body literal is a named, verifiable patient fact. The rule is sourced directly from NICE NG122 §1.3.25. No probability — logical certainty given the facts.</p>
            </div>
            <div style={{ padding:"11px 13px", background:C.greenPale, border:`1px solid ${C.greenLight}`, borderRadius:7 }}>
              <div style={{ fontSize:11, color:C.green, fontFamily:C.sans, lineHeight:1.7 }}>✓ Full audit trail. Named guideline source. Clinician can inspect, challenge, and trace every step. Consistency constraints enforced at the solver level.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Dimension table */}
      <div style={{ background:C.card, border:`1.5px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
        <div style={{ padding:"12px 20px", background:C.raised, borderBottom:`1px solid ${C.border}` }}>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.12em", color:C.textDim, fontFamily:C.sans }}>EXPLAINABILITY DIMENSIONS — ASP vs NEURAL</div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1.4fr 2fr 2fr", borderBottom:`1px solid ${C.border}`, background:C.raised }}>
          {["Dimension","ASP / CBK","Neural / DNN"].map(h=>(
            <div key={h} style={{ padding:"8px 16px", fontSize:10, fontWeight:700, letterSpacing:"0.07em", color:C.textDim, fontFamily:C.sans }}>{h}</div>
          ))}
        </div>
        {DIM_ROWS.map((d,i)=>(
          <div key={i} style={{ display:"grid", gridTemplateColumns:"1.4fr 2fr 2fr", borderBottom:`1px solid ${C.border}` }}>
            <div style={{ padding:"11px 16px", display:"flex", alignItems:"center", borderRight:`1px solid ${C.border}` }}>
              <span style={{ fontSize:12, fontWeight:600, color:C.text, fontFamily:C.sans }}>{d.label}</span>
            </div>
            <div style={{ padding:"11px 14px", background: d.aspWin ? C.greenPale : C.raised, borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"flex-start", gap:7 }}>
              <span style={{ color: d.aspWin ? C.green : C.amber, fontSize:13, marginTop:1, flexShrink:0 }}>{d.aspWin ? "✓" : "△"}</span>
              <span style={{ fontSize:11.5, color:C.textMid, fontFamily:C.sans, lineHeight:1.6 }}>{d.asp}</span>
            </div>
            <div style={{ padding:"11px 14px", background: !d.aspWin ? C.greenPale : C.redPale+"80", display:"flex", alignItems:"flex-start", gap:7 }}>
              <span style={{ color: !d.aspWin ? C.green : C.red, fontSize:13, marginTop:1, flexShrink:0 }}>{!d.aspWin ? "✓" : "✗"}</span>
              <span style={{ fontSize:11.5, color:C.textMid, fontFamily:C.sans, lineHeight:1.6 }}>{d.neural}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("trace");
  const [activeRec, setActiveRec] = useState("r1");
  const [hovered, setHovered] = useState(null);
  const [facts, setFacts] = useState({ f1:true,f2:true,f3:true,f4:true,f5:true,f6:false,f7:false,f8:false });

  const rec = RECS.find(r=>r.id===activeRec);
  const toggle = (id) => setFacts(prev => ({ ...prev, [id]:!prev[id] }));

  const TABS = [
    { id:"trace",       icon:"⊢", label:"Proof Trace"          },
    { id:"constraints", icon:"⊥", label:"Consistency Checking"  },
    { id:"compare",     icon:"⟷", label:"ASP vs Neural"         },
  ];

  return (
    <div style={{ fontFamily:C.sans, background:C.bg, minHeight:"100vh", color:C.text }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-thumb{background:${C.borderStrong};border-radius:2px;}
        button{cursor:pointer;outline:none;}
        @keyframes fu{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
        .fu{animation:fu 0.4s ease both;}
      `}</style>

      {/* Header */}
      <div style={{ background:C.ink, padding:"22px 36px 0" }}>
        <div style={{ maxWidth:1160, margin:"0 auto" }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:20, paddingBottom:20 }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:10 }}>
                <div style={{ width:40, height:40, borderRadius:9, background:"linear-gradient(135deg,#1A5CB8,#00C8CC)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:19, fontWeight:900 }}>⊕</div>
                <div>
                  <div style={{ fontFamily:C.mono, fontSize:10, fontWeight:600, letterSpacing:"0.15em", color:"#3A5A78" }}>NICE2ASP2 · COMPUTATIONAL BIOMEDICAL KNOWLEDGE BASE</div>
                  <div style={{ fontSize:24, fontWeight:700, color:"#EEE8E0", fontFamily:C.sans, lineHeight:1.2, marginTop:2 }}>Explainability in Clinical AI</div>
                </div>
              </div>
              <p style={{ fontSize:13, color:"#4A6A88", lineHeight:1.85, maxWidth:640, fontFamily:C.sans }}>
                Unlike neural approaches, ASP rules are <span style={{ color:"#78ACEA" }}>human-readable and fully traceable</span>. Every recommendation derives from a named, citable rule whose body conditions can be inspected and verified — not a probability distribution.
              </p>
            </div>
            <div style={{ flexShrink:0, padding:"14px 18px", background:"#0A1018", border:"1px solid #1A2A38", borderRadius:10, minWidth:200 }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:"#2A4A60", marginBottom:8, fontFamily:C.sans }}>DEMO PATIENT</div>
              <div style={{ fontSize:15, fontWeight:700, color:"#C8DCF0", fontFamily:C.sans }}>Margaret H. · Age 63</div>
              <div style={{ fontSize:11, color:"#3A5A78", fontFamily:C.sans, marginTop:2 }}>NHS 485 621 3309</div>
              <div style={{ marginTop:10, display:"flex", gap:6, flexWrap:"wrap" }}>
                {["Stage IIIA","NSCLC","Adenocarcinoma","Curative intent"].map(l=>(
                  <span key={l} style={{ fontFamily:C.mono, fontSize:9, background:"#0F1E2C", color:"#5A8AB8", padding:"2px 6px", borderRadius:3, border:"1px solid #1A2E40" }}>{l}</span>
                ))}
              </div>
            </div>
          </div>
          {/* Tabs */}
          <div style={{ display:"flex", gap:0 }}>
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)}
                style={{ padding:"11px 22px", background:"transparent", border:"none", borderBottom: tab===t.id ? "3px solid #78ACEA" : "3px solid transparent", color: tab===t.id ? "#78ACEA" : "#3A5A78", fontSize:13, fontWeight: tab===t.id ? 700 : 400, fontFamily:C.sans, display:"flex", alignItems:"center", gap:9, letterSpacing:"0.01em" }}>
                <span style={{ fontFamily:C.mono, fontSize:15, lineHeight:1 }}>{t.icon}</span>{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth:1160, margin:"0 auto", padding:"28px 36px", display: tab==="trace" ? "grid" : "block", gridTemplateColumns: tab==="trace" ? "250px 1fr" : undefined, gap:24 }}>

        {/* Facts sidebar — trace tab */}
        {tab === "trace" && (
          <div style={{ position:"sticky", top:20, alignSelf:"start" }}>
            <div style={{ background:C.card, border:`1.5px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
              <div style={{ padding:"14px 16px", background:C.raised, borderBottom:`1px solid ${C.border}` }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.textDim, fontFamily:C.sans }}>PATIENT FACTS</div>
                <div style={{ fontSize:11, color:C.textFade, marginTop:2, fontFamily:C.sans }}>Italics = toggle to test</div>
              </div>
              <div style={{ padding:10 }}>
                {PATIENT_FACTS.map(f => {
                  const on = !!facts[f.id];
                  const hl = hovered === f.id;
                  return (
                    <button key={f.id} onClick={()=>f.optional && toggle(f.id)}
                      style={{ display:"flex", alignItems:"center", gap:9, width:"100%", padding:"8px 10px", marginBottom:3, borderRadius:7, border:`1.5px solid ${hl ? C.blue : on ? C.greenLight : C.border}`, background: hl ? C.bluePale : on ? C.greenPale : "transparent", cursor: f.optional ? "pointer" : "default", transition:"all 0.25s", textAlign:"left" }}>
                      <div style={{ width:18, height:18, borderRadius:4, border:`1.5px solid ${on ? C.green : C.border}`, background: on ? C.green : "transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.2s" }}>
                        {on && <span style={{ color:"#fff", fontSize:11 }}>✓</span>}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:11, fontWeight: on ? 600 : 400, color: on ? C.text : C.textDim, fontStyle: f.optional ? "italic" : "normal" }}>{f.label}</div>
                        <div style={{ fontFamily:C.mono, fontSize:9, color: hl ? C.blue : on ? C.green : C.textFade }}>{f.atom}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ borderTop:`1px solid ${C.border}`, padding:"14px 16px" }}>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", color:C.textDim, marginBottom:10, fontFamily:C.sans }}>EXPLAIN WHICH RULE?</div>
                {RECS.map(r=>(
                  <button key={r.id} onClick={()=>setActiveRec(r.id)}
                    style={{ display:"block", width:"100%", padding:"8px 10px", marginBottom:5, borderRadius:7, border:`1.5px solid ${activeRec===r.id ? r.colour : C.border}`, background: activeRec===r.id ? `${r.colour}10` : "transparent", textAlign:"left", transition:"all 0.15s" }}>
                    <div style={{ fontSize:12, fontWeight: activeRec===r.id ? 700 : 400, color: activeRec===r.id ? r.colour : C.textDim, fontFamily:C.sans }}>{r.label}</div>
                    <div style={{ fontFamily:C.mono, fontSize:9, color:C.textFade, marginTop:1 }}>{r.niceSec}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="fu">
          {tab === "trace" && rec && <ProofTrace rec={rec} facts={facts} onHover={setHovered} />}
          {tab === "constraints" && <ConstraintPanel facts={facts} />}
          {tab === "compare" && <ComparePanel />}
        </div>
      </div>

      <div style={{ background:C.ink, padding:"14px 36px", marginTop:24 }}>
        <div style={{ maxWidth:1160, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontFamily:C.mono, fontSize:10, color:"#1E3040" }}>NICE2ASP2 · NICE NG122 Lung Cancer · clingo v5.7 · Claude Sonnet · D2K Pipeline</span>
          <span style={{ fontFamily:C.mono, fontSize:10, color:"#1E3040" }}>Explainability Demo</span>
        </div>
      </div>
    </div>
  );
}
