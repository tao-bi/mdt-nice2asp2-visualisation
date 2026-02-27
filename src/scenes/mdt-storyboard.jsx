import { useState, useEffect, useRef } from "react";

const C = {
  void:"#06080C",deep:"#0B0F18",surface:"#111820",card:"#161E2A",
  border:"#1C2A3A",borderHi:"#284060",dim:"#304860",mist:"#5A7898",
  fog:"#8AAAC8",text:"#C8DCF0",bright:"#E8F4FF",
  gold:"#C8960A",goldLt:"#F0C040",goldFt:"#3A2800",
  teal:"#00C8C0",tealDp:"#004840",green:"#10C870",greenDp:"#082818",
  amber:"#E8860A",amberDp:"#3A2008",red:"#E84040",redDp:"#380808",
  violet:"#9878F8",violetDp:"#1E1040",
  // Patient agent — warm rose/blush
  rose:"#E87880",roseDp:"#3A1018",roseLight:"#FFB0B8",roseFaint:"#1E0A10",
};

const SCENES=[
  {
    id:"s0",act:"PROLOGUE",time:"23:59",
    title:"The System Never Sleeps",
    subtitle:"Overnight batch processing",
    colour:C.violet,colourDp:C.violetDp,icon:"◉",
    setting:"Hospital server room — the night before MDT",
    narrative:"While the clinical team sleeps, the CBK system runs overnight. Every patient on tomorrow's MDT list is passed through the ASP rules engine. Patient flags are extracted from the EPR — staging, histology, imaging, performance status. Rules fire silently. Gaps are logged.",
    keyPoint:"The AI reads every NICE guideline. Every night. Without fatigue.",
    tag:"Overnight Batch · D2K Pipeline"
  },
  {
    id:"s1",act:"SCENE 1",time:"07:30",
    title:"The Coordinator Arrives",
    subtitle:"Pre-generated recommendation sheets",
    colour:C.goldLt,colourDp:C.goldFt,icon:"⊞",
    setting:"MDT coordinator's office — 30 minutes before the meeting",
    narrative:"The MDT coordinator opens the system to find every case already prepared. For each patient, the ASP engine has derived recommendations — human-readable, traceable to named NICE rules. Missing investigations are flagged clearly before anyone enters the room.",
    keyPoint:'"PET-CT not yet done — required before curative intent decision. NICE §1.3.4."',
    tag:"Case Preparation · Human-Readable Output"
  },
  {
    id:"s2",act:"SCENE 2",time:"EVENING PRIOR",
    title:"The Patient's Voice",
    subtitle:"Conversational agent gathers lived experience",
    colour:C.roseLight,colourDp:C.roseDp,icon:"♡",
    setting:"Patient's home — the evening before the MDT meeting",
    narrative:"Before the clinical team ever convenes, Margaret is invited to share what matters most to her. A gentle conversational agent — not a form — asks about her daily life, her fears, her priorities, and what she values beyond survival. These become structured preference flags that feed directly into the MDT workflow.",
    keyPoint:"The MDT knows her staging. Now it knows her. Both shape the recommendation.",
    tag:"Patient Voice · Shared Decision-Making · PROMs"
  },
  {
    id:"s3",act:"SCENE 3",time:"08:15",
    title:"Live Decision Support",
    subtitle:"New information surfaces mid-discussion",
    colour:C.teal,colourDp:C.tealDp,icon:"⟳",
    setting:"MDT meeting room — case under active discussion",
    narrative:'The team is discussing Margaret H. A colleague says: "Actually, she\'s declined bronchoscopy." A clinician toggles the flag. Instantly, the recommendation shifts — sputum cytology fires instead. The rule that changed is shown, with its NICE citation. No debate about what the guideline says.',
    keyPoint:"Recommendations update in real time as clinical facts change.",
    tag:"Live Flag Toggle · Instant Re-inference"
  },
  {
    id:"s4",act:"SCENE 4",time:"08:42",
    title:"The Nodal Staging Debate",
    subtitle:"EBUS vs flexible bronchoscopy",
    colour:C.amber,colourDp:C.amberDp,icon:"⚖",
    setting:"MDT room — two specialists disagree",
    narrative:"The radiologist favours proceeding to treatment. The pulmonologist wants EBUS first. The system surfaces the decision logic transparently: if nodal staging would affect treatment AND nodes are enlarged → EBUS-TBNA fires. The debate is now about facts, not habit. The rule is visible to everyone.",
    keyPoint:"The tool replaces 'in my experience' with 'per NICE §1.3.19, because...'",
    tag:"Disagreement Resolution · Transparent Logic"
  },
  {
    id:"s5",act:"SCENE 5",time:"09:10",
    title:"Audit Trail Auto-Populated",
    subtitle:"Defensible documentation without burden",
    colour:C.green,colourDp:C.greenDp,icon:"✦",
    setting:"MDT outcome form — end of case discussion",
    narrative:'The outcome is recorded. The MDT form auto-populates with the recommendation, its NICE reference, and the exact ASP rule that produced it. "Recommendation: PET-CT. Rationale: NICE §1.3.4. Rule: offer_pet_ct(p1) :- known_lung_cancer(p1), curative_intent_candidate(p1)." No extra typing.',
    keyPoint:"Every decision is traceable. Every recommendation is citable. No extra burden.",
    tag:"Auto-Documentation · Governance Ready"
  },
  {
    id:"s6",act:"SCENE 6",time:"FUTURE",
    title:"Where It Goes Next",
    subtitle:"Extensions for full MDT use",
    colour:C.fog,colourDp:C.surface,icon:"⟶",
    setting:"The road ahead",
    narrative:"Surgery vs SABR vs chemoradiotherapy. FEV1/DLCO thresholds. PROMs data. Patient preference flags. Shared decision-making documentation. The current prototype handles staging (NG122). A full system extends to treatment decisions — all with the same transparent, traceable, rule-based architecture.",
    keyPoint:"The architecture scales. The explainability never compromises.",
    tag:"Future Extensions · Treatment Pathways"
  },
  {
    id:"s7",act:"EPILOGUE",time:"ALWAYS",
    title:"A Prompt, Not an Authority",
    subtitle:"The key cultural point",
    colour:C.mist,colourDp:C.deep,icon:"◈",
    setting:"Reflection on the role of AI in clinical practice",
    narrative:"The MDT chair still leads. Specialists still exercise judgement. The patient's values still take precedence. The AI is a very well-read, very fast, never-tired MDT coordinator — one who has memorised every NICE guideline and will not let the team skip a step under time pressure.",
    keyPoint:"The tool ensures nothing is missed. Humans decide everything that matters.",
    tag:"Human-in-the-Loop · Clinical Governance"
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   MOCKUPS
   ═══════════════════════════════════════════════════════════════════════════ */

function M0(){
  const [processed,setProcessed]=useState(0);
  const [tick,setTick]=useState(0);
  useEffect(()=>{
    const t=setInterval(()=>{setTick(x=>x+1);setProcessed(x=>Math.min(x+1,5));},700);
    return()=>clearInterval(t);
  },[]);
  const pts=[
    {n:"Margaret H.",gap:"Brain MRI missing"},
    {n:"Derek F.",   gap:null},
    {n:"Yvonne T.",  gap:"Anaesthetic Ax"},
    {n:"Brian O.",   gap:null},
    {n:"Sarah K.",   gap:"PET-CT awaited"},
  ];
  return(
    <div style={{background:"#04060A",borderRadius:8,padding:14,height:"100%",fontFamily:"monospace",fontSize:11,overflow:"hidden",display:"flex",flexDirection:"column",gap:8}}>
      <div style={{color:"#304060",fontSize:10,letterSpacing:"0.1em"}}>NICE2ASP² · BATCH RUN · 23:59:{String(tick%60).padStart(2,"0")}</div>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
        <div style={{width:6,height:6,borderRadius:"50%",background:C.violet,animation:"blink 1s infinite"}}/>
        <span style={{color:C.violet,fontSize:10}}>clingo v5.7 · solving {pts.length} vignettes</span>
      </div>
      {pts.map((p,i)=>(
        <div key={p.n} style={{display:"flex",alignItems:"center",gap:8,opacity:i<processed?1:0.15,transition:"opacity 0.5s",padding:"4px 6px",background:i<processed?"#0A1208":"transparent",borderRadius:4,border:`1px solid ${i<processed?"#1A3020":"transparent"}`}}>
          <div style={{width:12,height:12,borderRadius:"50%",background:i<processed?C.green:C.dim,flexShrink:0,fontSize:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white"}}>{i<processed?"✓":""}</div>
          <span style={{color:i<processed?C.text:C.dim,flex:1,fontSize:11}}>{p.n}</span>
          {i<processed&&p.gap&&<span style={{fontSize:9,color:C.amber,background:C.amberDp,padding:"1px 5px",borderRadius:3}}>⚠ {p.gap}</span>}
        </div>
      ))}
      <div style={{marginTop:"auto",borderTop:`1px solid ${C.border}`,paddingTop:8,fontSize:10,color:C.goldLt}}>
        ⟶ {processed}/{pts.length} cases · {tick*200}ms · {processed===5?"COMPLETE":"RUNNING"}
      </div>
    </div>
  );
}

function M1(){
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",overflow:"hidden",display:"flex",flexDirection:"column",gap:8}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em"}}>PRE-GENERATED RECOMMENDATION SHEET · 07:30</div>
      {[
        {name:"Margaret H.",stage:"IIIA",recs:["Brain MRI (§1.3.25)","cCRT + Durvalumab"],gap:"⚠ Brain MRI not yet performed"},
        {name:"Derek F.",   stage:"IIA", recs:["Surgical lobectomy","Brain CT (§1.3.24)"],gap:null},
        {name:"Yvonne T.",  stage:"IA2", recs:["SABR (§1.4.9)","Osimertinib adjuvant"],  gap:"⚠ Anaesthetic assessment required"},
      ].map(p=>(
        <div key={p.name} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:6,padding:"9px 11px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
            <span style={{fontWeight:700,fontSize:12,color:C.bright}}>{p.name}</span>
            <span style={{fontSize:10,fontFamily:"monospace",background:C.dim,color:C.text,padding:"1px 7px",borderRadius:3}}>{p.stage}</span>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:p.gap?6:0}}>
            {p.recs.map(r=>(
              <span key={r} style={{fontSize:10,background:C.greenDp,color:C.green,padding:"2px 7px",borderRadius:3,border:`1px solid ${C.green}30`}}>✓ {r}</span>
            ))}
          </div>
          {p.gap&&<div style={{fontSize:10,color:C.amber,background:C.amberDp,padding:"3px 8px",borderRadius:3,border:`1px solid ${C.amber}30`}}>{p.gap}</div>}
        </div>
      ))}
      <div style={{fontSize:10,color:C.dim,textAlign:"center",marginTop:"auto"}}>Each item cites the NICE rule that generated it</div>
    </div>
  );
}

/* ── M2: PATIENT CONVERSATIONAL AGENT ──────────────────────────────────────── */
function M2(){
  const CONVERSATION=[
    {
      from:"agent",
      text:"Hello Margaret. I'm here to help make sure your voice is part of tomorrow's discussion. There are no right or wrong answers — this is just about what matters to you. How are you feeling about everything right now?",
      delay:0
    },
    {
      from:"patient",
      text:"Honestly, I'm frightened. I keep thinking about my grandchildren. I just want to be well enough to see them grow up.",
      delay:800,
      flags:[]
    },
    {
      from:"agent",
      text:"That's completely understandable, and it's really important we know that. Can I ask — when you think about treatment, what matters most to you? Some people prioritise having the best chance of cure, even if treatment is tough. Others prioritise maintaining their quality of daily life. What feels right for you?",
      delay:0
    },
    {
      from:"patient",
      text:"I want to fight this, but I can't be bed-ridden for months. I look after my husband — he has dementia. If I'm not functioning, there's no one else.",
      delay:800,
      flags:["carer_responsibility(p1)","prefers_function_preserving_treatment(p1)"]
    },
    {
      from:"agent",
      text:"That's really important context, thank you. Has anyone talked to you about the different treatment options? I want to make sure you know what you might be asked to consider.",
      delay:0
    },
    {
      from:"patient",
      text:"They mentioned radiotherapy and chemotherapy together. The side effects sound very hard. I'm also worried about losing my hair — I know that sounds silly.",
      delay:800,
      flags:["concerned_about_side_effects(p1)","low_tolerance_for_treatment_burden(p1)"]
    },
    {
      from:"agent",
      text:"It doesn't sound silly at all — these things matter. One last question: if the team presents you with options, would you like to be involved in choosing, or would you prefer the doctors to lead?",
      delay:0
    },
    {
      from:"patient",
      text:"I want to know what's happening and why. But I trust the doctors. I'd want to be part of the decision — just explained clearly.",
      delay:800,
      flags:["prefers_shared_decision_making(p1)","wants_clear_explanation(p1)","high_decision_involvement(p1)"]
    },
  ];

  const [step,setStep]=useState(0);
  const [showFlags,setShowFlags]=useState(false);
  const scrollRef=useRef(null);

  const allFlags=CONVERSATION.flatMap(c=>c.flags||[]);
  const visibleConvo=CONVERSATION.slice(0,step+1);

  useEffect(()=>{
    if(scrollRef.current) scrollRef.current.scrollTop=scrollRef.current.scrollHeight;
  },[step]);

  const advance=()=>{
    if(step<CONVERSATION.length-1) setStep(s=>s+1);
    else setShowFlags(true);
  };

  return(
    <div style={{height:"100%",display:"flex",flexDirection:"column",gap:0,background:C.roseDp,borderRadius:8,overflow:"hidden",border:`1px solid ${C.rose}22`}}>
      {/* Chat header */}
      <div style={{padding:"10px 14px",background:"#1A0A10",borderBottom:`1px solid ${C.rose}22`,display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
        <div style={{width:28,height:28,borderRadius:"50%",background:`linear-gradient(135deg,${C.rose},${C.roseLight})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>♡</div>
        <div>
          <div style={{fontSize:12,fontWeight:700,color:C.roseLight}}>Your Care Companion</div>
          <div style={{fontSize:10,color:C.rose}}>Confidential · Your responses inform your MDT team</div>
        </div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:C.green,animation:"blink 2s infinite"}}/>
          <span style={{fontSize:9,color:C.green}}>live</span>
        </div>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} style={{flex:1,overflowY:"auto",padding:"12px 12px 8px",display:"flex",flexDirection:"column",gap:10}}>
        {visibleConvo.map((msg,i)=>{
          const isAgent=msg.from==="agent";
          return(
            <div key={i} style={{display:"flex",flexDirection:"column",alignItems:isAgent?"flex-start":"flex-end",gap:4,animation:"msgIn 0.3s ease"}}>
              {isAgent&&(
                <div style={{fontSize:9,color:C.rose,marginLeft:2,letterSpacing:"0.06em",fontWeight:600}}>CARE COMPANION</div>
              )}
              {!isAgent&&(
                <div style={{fontSize:9,color:C.fog,marginRight:2,letterSpacing:"0.06em"}}>MARGARET H.</div>
              )}
              <div style={{
                maxWidth:"88%",padding:"8px 12px",borderRadius:isAgent?"4px 12px 12px 12px":"12px 4px 12px 12px",
                background:isAgent?"#1A0A14":C.card,
                border:`1px solid ${isAgent?C.rose+"33":C.border}`,
                fontSize:11,color:isAgent?C.roseLight:C.text,lineHeight:1.65,
              }}>
                {msg.text}
              </div>
              {/* Flags being captured */}
              {msg.flags&&msg.flags.length>0&&(
                <div style={{display:"flex",flexWrap:"wrap",gap:3,justifyContent:"flex-end",marginTop:2}}>
                  {msg.flags.map(f=>(
                    <div key={f} style={{fontSize:9,fontFamily:"monospace",color:C.green,background:C.greenDp,padding:"1px 6px",borderRadius:3,border:`1px solid ${C.green}22`,display:"flex",alignItems:"center",gap:4}}>
                      <span style={{opacity:0.6}}>⊕</span>{f}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Final structured output panel */}
        {showFlags&&(
          <div style={{background:"#0A1208",border:`1px solid ${C.green}33`,borderRadius:8,padding:10,marginTop:6,animation:"msgIn 0.4s ease"}}>
            <div style={{fontSize:10,fontWeight:700,color:C.green,letterSpacing:"0.08em",marginBottom:8}}>⊕ PATIENT FLAGS → ASP KNOWLEDGE BASE</div>
            {allFlags.map(f=>(
              <div key={f} style={{fontFamily:"monospace",fontSize:10,color:C.green,padding:"3px 0",borderBottom:`1px solid ${C.greenDp}`,display:"flex",alignItems:"center",gap:6}}>
                <span style={{color:C.green,opacity:0.5}}>✓</span>{f}.
              </div>
            ))}
            <div style={{fontSize:10,color:C.mist,marginTop:8,lineHeight:1.6}}>
              These flags are now available to the MDT system alongside clinical staging data.
            </div>
          </div>
        )}
      </div>

      {/* Advance button */}
      {!showFlags&&(
        <div style={{padding:"8px 12px",borderTop:`1px solid ${C.rose}22`,flexShrink:0}}>
          <button onClick={advance} style={{width:"100%",padding:"7px",borderRadius:6,border:`1px solid ${C.rose}44`,background:step<CONVERSATION.length-1?"#2A0A14":"transparent",color:C.roseLight,fontSize:11,fontWeight:600,cursor:"pointer",transition:"all 0.2s"}}>
            {step===0?"Begin conversation →":step<CONVERSATION.length-1?"Continue →":"See captured flags →"}
          </button>
        </div>
      )}
    </div>
  );
}

function M3(){
  const [bronch,setBronch]=useState(true);
  const [flash,setFlash]=useState(false);
  const toggle=()=>{setBronch(b=>!b);setFlash(true);setTimeout(()=>setFlash(false),500);};
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",display:"flex",flexDirection:"column",gap:8,overflow:"hidden"}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em"}}>LIVE UPDATE · Margaret H. · Meeting in progress</div>
      <div style={{padding:"6px 10px",background:"#0A1828",border:`1px solid #1A3050`,borderRadius:5,fontSize:11,color:C.fog,fontStyle:"italic"}}>
        "Actually — she's declined bronchoscopy."
      </div>
      <div style={{display:"flex",gap:8,alignItems:"center",background:C.card,border:`1px solid ${bronch?C.teal:C.border}`,borderRadius:6,padding:"8px 10px",transition:"border-color 0.3s"}}>
        <button onClick={toggle} style={{width:22,height:22,borderRadius:4,border:`1.5px solid ${bronch?C.teal:C.border}`,background:bronch?C.teal:"transparent",color:"white",fontSize:11,cursor:"pointer",flexShrink:0,transition:"all 0.2s"}}>{bronch?"✓":""}</button>
        <span style={{fontSize:11,fontFamily:"monospace",color:bronch?C.text:C.mist}}>declines_bronchoscopy(p1)</span>
        <button onClick={toggle} style={{marginLeft:"auto",fontSize:10,color:C.teal,background:"transparent",border:`1px solid ${C.teal}44`,borderRadius:4,padding:"2px 8px",cursor:"pointer"}}>toggle</button>
      </div>
      <div style={{flex:1,borderRadius:6,border:`1px solid ${bronch?C.teal+"44":C.border}`,background:bronch?C.tealDp:C.card,padding:10,transition:"all 0.35s",opacity:flash?0:1}}>
        <div style={{fontSize:11,fontWeight:700,color:bronch?C.teal:C.fog,marginBottom:6}}>{bronch?"✓ offer_sputum_cytology(p1) — FIRES":"✓ offer_flexible_bronchoscopy(p1) — FIRES"}</div>
        <div style={{fontFamily:"monospace",fontSize:10,color:bronch?C.teal:C.fog,lineHeight:1.9}}>
          {bronch
            ?<>{`offer_sputum_cytology(P) :-`}<br/>&nbsp;&nbsp;{`has_central_nodule(P) ✓,`}<br/>&nbsp;&nbsp;{`declines_bronchoscopy(P) ✓.`}<br/><span style={{color:C.goldLt}}>NICE §1.3.1</span></>
            :<>{`offer_flexible_bronchoscopy(P) :-`}<br/>&nbsp;&nbsp;{`has_central_lesion(P) ✓,`}<br/>&nbsp;&nbsp;{`not declines_bronchoscopy(P) ✓.`}<br/><span style={{color:C.goldLt}}>NICE §1.3.17</span></>
          }
        </div>
      </div>
    </div>
  );
}

function M4(){
  const [nodes,setNodes]=useState(true);
  const [affects,setAffects]=useState(true);
  const ebus=nodes&&affects;
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",display:"flex",flexDirection:"column",gap:8,overflow:"hidden"}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em"}}>NODAL STAGING DECISION LOGIC · Live</div>
      <div style={{padding:"5px 10px",background:"#1A1008",border:`1px solid ${C.amber}33`,borderRadius:5}}>
        <div style={{fontSize:10,color:C.amber,marginBottom:2}}>Radiologist: "Proceed to treatment."</div>
        <div style={{fontSize:10,color:C.fog}}>Pulmonologist: "We need EBUS first."</div>
      </div>
      {[
        {label:"enlarged_intrathoracic_nodes(p1)",val:nodes,set:setNodes},
        {label:"nodal_staging_affects_treatment(p1)",val:affects,set:setAffects},
      ].map(f=>(
        <div key={f.label} style={{display:"flex",gap:7,alignItems:"center",background:C.card,border:`1px solid ${f.val?C.amber+"55":C.border}`,borderRadius:5,padding:"6px 9px",transition:"border-color 0.2s"}}>
          <button onClick={()=>f.set(v=>!v)} style={{width:18,height:18,borderRadius:3,border:`1.5px solid ${f.val?C.amber:C.border}`,background:f.val?C.amber:"transparent",color:"white",fontSize:10,cursor:"pointer",flexShrink:0}}>{f.val?"✓":""}</button>
          <span style={{fontSize:10,fontFamily:"monospace",color:f.val?C.text:C.mist}}>{f.label}</span>
        </div>
      ))}
      <div style={{flex:1,borderRadius:6,border:`2px solid ${ebus?C.amber:C.border}`,background:ebus?C.amberDp:C.card,padding:10,transition:"all 0.3s"}}>
        <div style={{fontSize:11,fontWeight:700,color:ebus?C.amber:C.fog,marginBottom:6}}>{ebus?"✓ EBUS-TBNA RECOMMENDED":"✓ Flexible Bronchoscopy — proceed"}</div>
        <div style={{fontFamily:"monospace",fontSize:10,color:ebus?C.goldLt:C.mist,lineHeight:1.9}}>
          {ebus
            ?<>{`offer_ebus_tbna(P) :-`}<br/>&nbsp;&nbsp;{`enlarged_intrathoracic_nodes(P) ✓,`}<br/>&nbsp;&nbsp;{`nodal_staging_affects_treatment(P) ✓.`}<br/><span style={{color:C.goldLt}}>NICE §1.3.19</span></>
            :<>{`offer_flexible_bronchoscopy(P) :-`}<br/>&nbsp;&nbsp;{`has_central_lesion(P),`}<br/>&nbsp;&nbsp;{`not nodal_staging_affects_treatment(P).`}<br/><span style={{color:C.mist}}>NICE §1.3.17</span></>
          }
        </div>
      </div>
    </div>
  );
}

function M5(){
  const [saved,setSaved]=useState(false);
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",display:"flex",flexDirection:"column",gap:8,overflow:"hidden"}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em"}}>MDT OUTCOME · AUTO-POPULATED · 09:10</div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:6,padding:10,flex:1,display:"flex",flexDirection:"column",gap:7}}>
        {[
          {k:"Patient",        v:"Margaret H. · NHS 485 621 3309",vc:C.bright},
          {k:"Recommendation", v:"PET-CT Scan",                    vc:C.green},
          {k:"NICE Reference", v:"NICE NG122 §1.3.4",              vc:C.goldLt},
          {k:"Date / Chair",   v:"26 Feb 2026 · Dr. A. Oyelaran", vc:C.fog},
        ].map(f=>(
          <div key={f.k} style={{display:"flex",flexDirection:"column",gap:2}}>
            <div style={{fontSize:9,color:C.mist,letterSpacing:"0.08em",textTransform:"uppercase"}}>{f.k}</div>
            <div style={{fontSize:12,fontWeight:600,color:f.vc}}>{f.v}</div>
          </div>
        ))}
        <div>
          <div style={{fontSize:9,color:C.mist,letterSpacing:"0.08em",marginBottom:4,textTransform:"uppercase"}}>ASP Rule (traceable)</div>
          <div style={{fontFamily:"monospace",fontSize:10,color:C.text,background:C.deep,padding:"7px 9px",borderRadius:4,lineHeight:1.8}}>
            <span style={{color:C.green}}>offer_pet_ct(p1)</span><span style={{color:C.mist}}> :- </span><br/>
            &nbsp;&nbsp;<span style={{color:C.text}}>known_lung_cancer(p1)</span><span style={{color:C.mist}}>,</span><br/>
            &nbsp;&nbsp;<span style={{color:C.text}}>curative_intent_candidate(p1)</span><span style={{color:C.mist}}>.</span>
          </div>
        </div>
        <button onClick={()=>setSaved(true)} style={{marginTop:"auto",width:"100%",padding:"8px",borderRadius:5,border:`1px solid ${C.green}44`,background:saved?C.greenDp:"transparent",color:saved?C.green:C.fog,fontWeight:700,fontSize:11,cursor:"pointer",transition:"all 0.3s"}}>
          {saved?"✓  Saved to Audit Record":"Sign & Save to Clinical Record"}
        </button>
      </div>
    </div>
  );
}

function M6(){
  const items=[
    {label:"Staging pathways (NG122)",       done:true},
    {label:"Diagnosis pathways (NG122)",      done:true},
    {label:"Patient preference agent",        done:true},
    {label:"Surgery vs SABR vs CRT",          done:false},
    {label:"FEV1/DLCO thresholds",            done:false},
    {label:"PROMs integration",               done:false},
    {label:"Shared decision-making docs",     done:false},
    {label:"Comorbidity rules (NG85, NG106)", done:false},
  ];
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",display:"flex",flexDirection:"column",gap:6,overflow:"hidden"}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em",marginBottom:4}}>ROADMAP · CURRENT + PLANNED</div>
      {items.map(e=>(
        <div key={e.label} style={{display:"flex",gap:8,alignItems:"center",padding:"5px 8px",background:e.done?C.greenDp:C.card,border:`1px solid ${e.done?C.green+"44":C.border}`,borderRadius:5}}>
          <span style={{color:e.done?C.green:C.mist,fontSize:12,flexShrink:0}}>{e.done?"✓":"○"}</span>
          <span style={{fontSize:11,color:e.done?C.green:C.fog}}>{e.label}</span>
          <span style={{marginLeft:"auto",fontSize:9,color:e.done?C.green:C.dim,fontWeight:700,fontFamily:"monospace"}}>{e.done?"LIVE":"PLANNED"}</span>
        </div>
      ))}
      <div style={{fontSize:10,color:C.dim,textAlign:"center",marginTop:"auto"}}>Same ASP architecture · same explainability</div>
    </div>
  );
}

function M7(){
  const roles=[
    {role:"MDT Chair",          action:"Leads. Final authority.",              icon:"◈",colour:C.goldLt},
    {role:"Clinical Specialists",action:"Exercise expert judgement.",          icon:"✦",colour:C.teal},
    {role:"Patient",            action:"Values and preferences take precedence.",icon:"♡",colour:C.roseLight},
    {role:"CBK / ASP System",   action:"Ensures nothing is missed.",           icon:"⊕",colour:C.violet},
  ];
  return(
    <div style={{background:C.deep,borderRadius:8,padding:12,height:"100%",display:"flex",flexDirection:"column",gap:8,overflow:"hidden"}}>
      <div style={{fontSize:10,color:C.mist,letterSpacing:"0.08em",marginBottom:2}}>HUMAN · AI · COLLABORATION</div>
      {roles.map(r=>(
        <div key={r.role} style={{display:"flex",gap:10,alignItems:"center",padding:"8px 10px",background:C.card,border:`1px solid ${C.border}`,borderRadius:6}}>
          <div style={{width:32,height:32,borderRadius:"50%",background:r.colour+"22",border:`1.5px solid ${r.colour}66`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,color:r.colour,flexShrink:0}}>{r.icon}</div>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:C.text}}>{r.role}</div>
            <div style={{fontSize:10,color:C.mist}}>{r.action}</div>
          </div>
        </div>
      ))}
      <div style={{marginTop:4,padding:"8px 10px",background:C.violetDp,border:`1px solid ${C.violet}44`,borderRadius:6}}>
        <div style={{fontSize:11,color:C.violet,fontStyle:"italic",lineHeight:1.65}}>"A very well-read, very fast, never-tired MDT coordinator — who has memorised every NICE guideline."</div>
      </div>
    </div>
  );
}

const MOCKUPS=[M0,M1,M2,M3,M4,M5,M6,M7];

/* ── FILM THUMB ──────────────────────────────────────────────────────────── */
function Thumb({scene,active,onClick}){
  const isPatient=scene.id==="s2";
  return(
    <div onClick={onClick} style={{cursor:"pointer",flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3,opacity:active?1:0.4,transition:"all 0.2s",transform:active?"scale(1.06)":"scale(0.97)"}}>
      <div style={{display:"flex",gap:3,marginBottom:1}}>
        {[0,1,2,3].map(i=><div key={i} style={{width:5,height:5,borderRadius:1,background:active?scene.colour:C.dim}}/>)}
      </div>
      <div style={{
        width:isPatient?92:78, height:isPatient?60:52,
        borderRadius:5,
        background:active?C.card:C.surface,
        border:`${isPatient?"2.5px":"2px"} solid ${active?scene.colour:C.border}`,
        display:"flex",alignItems:"center",justifyContent:"center",
        position:"relative",overflow:"hidden",
        boxShadow:isPatient&&active?`0 0 16px ${scene.colour}44`:"none",
      }}>
        <div style={{fontSize:isPatient?28:24,color:active?scene.colour:C.dim}}>{scene.icon}</div>
        <div style={{position:"absolute",bottom:2,right:5,fontSize:8,fontFamily:"monospace",color:scene.colour+"88"}}>{scene.time}</div>
        {isPatient&&(
          <div style={{position:"absolute",top:3,left:5,fontSize:8,color:scene.colour+"88",letterSpacing:"0.04em"}}>NEW</div>
        )}
        {active&&<div style={{position:"absolute",inset:0,border:`1px solid ${scene.colour}`,borderRadius:3,boxShadow:`inset 0 0 12px ${scene.colour}22`}}/>}
      </div>
      <div style={{display:"flex",gap:3}}>
        {[0,1,2,3].map(i=><div key={i} style={{width:5,height:5,borderRadius:1,background:active?scene.colour:C.dim}}/>)}
      </div>
      <div style={{fontSize:9,color:active?scene.colour:C.dim,fontWeight:active?700:400,letterSpacing:"0.05em",textAlign:"center",maxWidth:isPatient?92:78,lineHeight:1.2}}>{scene.act}</div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Storyboard(){
  const [active,setActive]=useState(0);
  const [animDir,setAnimDir]=useState(1);
  const [animating,setAnimating]=useState(false);
  const [key,setKey]=useState(0);

  const scene=SCENES[active];
  const Mockup=MOCKUPS[active];
  const isPatientScene=scene.id==="s2";

  const go=(next)=>{
    if(animating||next===active||next<0||next>=SCENES.length)return;
    setAnimDir(next>active?1:-1);
    setAnimating(true);
    setTimeout(()=>{setActive(next);setKey(k=>k+1);setAnimating(false);},280);
  };

  return(
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:C.void,minHeight:"100vh",color:C.text,display:"flex",flexDirection:"column"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;}::-webkit-scrollbar-thumb{background:#1C2A3A;}
        @keyframes slideR{from{opacity:0;transform:translateX(32px);}to{opacity:1;transform:translateX(0);}}
        @keyframes slideL{from{opacity:0;transform:translateX(-32px);}to{opacity:1;transform:translateX(0);}}
        @keyframes blink{0%,100%{opacity:1;}50%{opacity:0.2;}}
        @keyframes msgIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}
        @keyframes patientGlow{0%,100%{box-shadow:0 0 0 0 rgba(232,120,128,0);}50%{box-shadow:0 0 24px 4px rgba(232,120,128,0.15);}}
        .sr{animation:slideR 0.3s ease both;}
        .sl{animation:slideL 0.3s ease both;}
        .cl{cursor:pointer;transition:all 0.15s;}
        .cl:hover{opacity:0.8;}
        .patient-glow{animation:patientGlow 3s ease infinite;}
      `}</style>

      {/* HEADER */}
      <div style={{background:C.void,borderBottom:`1px solid ${isPatientScene?C.rose+"33":C.border}`,padding:"0 24px",height:50,display:"flex",alignItems:"center",gap:16,flexShrink:0,transition:"border-color 0.5s"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:30,height:30,borderRadius:7,background:isPatientScene?`linear-gradient(135deg,${C.rose},${C.roseLight})`:`linear-gradient(135deg,${C.violet},${C.teal})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,transition:"background 0.5s"}}>
            {isPatientScene?"♡":"⊕"}
          </div>
          <div>
            <div style={{fontFamily:"'DM Serif Display',serif",fontSize:15,lineHeight:1.2}}>
              NICE2ASP² <span style={{fontFamily:"'DM Sans',sans-serif",fontSize:11,color:C.mist,fontWeight:400}}>· MDT Workflow Storyboard</span>
            </div>
            <div style={{fontSize:9,color:C.dim,letterSpacing:"0.12em"}}>COMPUTATIONAL BIOMEDICAL KNOWLEDGE BASE · LUNG CANCER</div>
          </div>
        </div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:14}}>
          <div style={{display:"flex",gap:5,alignItems:"center"}}>
            {SCENES.map((_,i)=>(
              <div key={i} onClick={()=>go(i)} className="cl"
                style={{width:active===i?18:6,height:6,borderRadius:3,background:active===i?scene.colour:C.dim,transition:"all 0.3s"}}/>
            ))}
          </div>
          <div style={{fontSize:11,color:C.mist,fontFamily:"'JetBrains Mono',monospace"}}>{active+1}/{SCENES.length}</div>
        </div>
      </div>

      {/* FILM STRIP */}
      <div style={{background:"#040608",borderBottom:`1px solid ${isPatientScene?C.rose+"22":C.border}`,padding:"10px 24px",display:"flex",gap:12,alignItems:"flex-end",overflowX:"auto",flexShrink:0,transition:"border-color 0.5s"}}>
        {SCENES.map((s,i)=>(
          <Thumb key={s.id} scene={s} active={active===i} onClick={()=>go(i)}/>
        ))}
      </div>

      {/* STAGE */}
      <div style={{flex:1,display:"flex",overflow:"hidden"}}>
        <button className="cl" onClick={()=>go(active-1)}
          style={{width:44,background:"transparent",border:"none",color:active>0?C.mist:C.dim,fontSize:28,cursor:active>0?"pointer":"default",flexShrink:0}}>‹</button>

        <div key={key} className={animDir>0?"sr":"sl"}
          style={{flex:1,display:"flex",flexDirection:"column",padding:"20px 12px 16px",gap:16,overflow:"hidden",minWidth:0}}>

          {/* Scene header */}
          <div style={{display:"flex",alignItems:"flex-start",gap:16,flexShrink:0,flexWrap:"wrap"}}>
            <div className={isPatientScene?"patient-glow":""} style={{
              width:52,height:52,borderRadius:12,
              background:scene.colour+"1A",
              border:`2px solid ${scene.colour}55`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:26,color:scene.colour,flexShrink:0,
              transition:"all 0.5s",
            }}>
              {scene.icon}
            </div>
            <div style={{flex:1,minWidth:200}}>
              <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:4,flexWrap:"wrap"}}>
                <span style={{fontSize:10,fontWeight:800,letterSpacing:"0.14em",color:scene.colour}}>{scene.act}</span>
                <span style={{color:C.border}}>·</span>
                <span style={{fontSize:10,fontFamily:"'JetBrains Mono',monospace",color:C.mist}}>{scene.time}</span>
                <span style={{color:C.border}}>·</span>
                <span style={{fontSize:10,color:C.dim,fontStyle:"italic"}}>{scene.setting}</span>
                {isPatientScene&&(
                  <span style={{fontSize:9,fontWeight:700,color:C.roseLight,background:C.roseDp,padding:"2px 8px",borderRadius:10,border:`1px solid ${C.rose}44`,letterSpacing:"0.06em"}}>★ NEW SCENE</span>
                )}
              </div>
              <h1 style={{fontFamily:"'DM Serif Display',serif",fontSize:24,color:isPatientScene?C.roseLight:C.bright,lineHeight:1.2,marginBottom:3,transition:"color 0.5s"}}>{scene.title}</h1>
              <div style={{fontSize:12,color:scene.colour,fontWeight:500}}>{scene.subtitle}</div>
            </div>
            <div style={{flexShrink:0,padding:"4px 12px",border:`1px solid ${scene.colour}44`,borderRadius:20,fontSize:10,color:scene.colour,background:scene.colour+"0D",fontWeight:600,letterSpacing:"0.03em",alignSelf:"flex-start"}}>
              {scene.tag}
            </div>
          </div>

          {/* Two-column body */}
          <div style={{flex:1,display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,overflow:"hidden",minHeight:0}}>

            {/* Narrative */}
            <div style={{display:"flex",flexDirection:"column",gap:12,overflow:"hidden"}}>
              <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                <div style={{width:20,height:2,borderRadius:1,background:scene.colour,transition:"background 0.5s"}}/>
                <div style={{fontSize:10,fontWeight:700,letterSpacing:"0.1em",color:C.mist}}>SCENE NARRATIVE</div>
              </div>
              <div style={{flex:1,background:isPatientScene?C.roseFaint:C.surface,border:`1px solid ${isPatientScene?C.rose+"22":C.border}`,borderRadius:10,padding:"16px 18px",position:"relative",overflow:"hidden",transition:"all 0.5s"}}>
                <div style={{position:"absolute",bottom:-16,right:8,fontSize:96,fontFamily:"'DM Serif Display',serif",color:scene.colour+"07",fontWeight:900,pointerEvents:"none",lineHeight:1}}>{active+1}</div>
                <p style={{fontSize:13,color:C.fog,lineHeight:1.85,marginBottom:16,position:"relative"}}>{scene.narrative}</p>

                {/* Patient scene: show how flags enter the clinical system */}
                {isPatientScene&&(
                  <div style={{marginBottom:14,padding:"10px 12px",background:"#0A1208",border:`1px solid ${C.green}33`,borderRadius:6}}>
                    <div style={{fontSize:9,fontWeight:700,color:C.green,letterSpacing:"0.08em",marginBottom:6}}>HOW IT ENTERS THE CLINICAL SYSTEM</div>
                    <div style={{fontFamily:"monospace",fontSize:10,color:C.green,lineHeight:1.9}}>
                      <div>carer_responsibility(p1). <span style={{color:C.dim}}>% informs urgency</span></div>
                      <div>prefers_function_preserving_treatment(p1).</div>
                      <div>low_tolerance_for_treatment_burden(p1).</div>
                      <div>prefers_shared_decision_making(p1).</div>
                    </div>
                  </div>
                )}

                <div style={{borderLeft:`3px solid ${scene.colour}`,paddingLeft:12,position:"relative"}}>
                  <div style={{fontSize:9,fontWeight:800,letterSpacing:"0.1em",color:scene.colour,marginBottom:4}}>KEY POINT</div>
                  <div style={{fontSize:13,color:isPatientScene?C.roseLight:C.bright,fontWeight:600,lineHeight:1.6,fontStyle:isPatientScene?"italic":"normal"}}>
                    {scene.keyPoint}
                  </div>
                </div>
              </div>

              {/* Patient scene extra callout */}
              {isPatientScene&&(
                <div style={{padding:"10px 14px",background:C.roseDp,border:`1px solid ${C.rose}33`,borderRadius:8,flexShrink:0}}>
                  <div style={{fontSize:10,fontWeight:700,color:C.roseLight,letterSpacing:"0.06em",marginBottom:5}}>WHY THIS MATTERS</div>
                  <div style={{fontSize:11,color:C.rose,lineHeight:1.7}}>
                    MDTs are increasingly required to document shared decision-making. A patient who is a sole carer, fears treatment burden, and prefers involvement changes the clinical calculus — even when the staging is identical to another patient's.
                  </div>
                </div>
              )}

              <div style={{display:"flex",gap:8,flexShrink:0}}>
                <button className="cl" onClick={()=>go(active-1)}
                  style={{flex:1,padding:"8px",borderRadius:7,border:`1px solid ${C.border}`,background:"transparent",color:active>0?C.mist:C.dim,fontSize:12,cursor:active>0?"pointer":"default",fontWeight:600}}>
                  ← Previous
                </button>
                <button className="cl" onClick={()=>go(active+1)}
                  style={{flex:1,padding:"8px",borderRadius:7,border:`1px solid ${active<SCENES.length-1?scene.colour+"66":C.border}`,background:active<SCENES.length-1?scene.colour+"14":"transparent",color:active<SCENES.length-1?scene.colour:C.dim,fontSize:12,cursor:active<SCENES.length-1?"pointer":"default",fontWeight:700}}>
                  Next →
                </button>
              </div>
            </div>

            {/* Mockup */}
            <div style={{display:"flex",flexDirection:"column",gap:10,overflow:"hidden"}}>
              <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                <div style={{width:20,height:2,borderRadius:1,background:scene.colour,transition:"background 0.5s"}}/>
                <div style={{fontSize:10,fontWeight:700,letterSpacing:"0.1em",color:C.mist}}>
                  {isPatientScene?"PATIENT COMPANION INTERFACE":"INTERFACE MOCKUP"}
                </div>
                <div style={{marginLeft:"auto",fontSize:9,color:C.dim,fontStyle:"italic"}}>
                  {[2,3,4,5].includes(active)?"interactive":"live simulation"}
                </div>
              </div>
              <div className={isPatientScene?"patient-glow":""} style={{flex:1,border:`1px solid ${scene.colour}33`,borderRadius:10,overflow:"hidden",background:isPatientScene?C.roseFaint:C.deep,display:"flex",flexDirection:"column",minHeight:0,transition:"background 0.5s"}}>
                {/* Window chrome */}
                <div style={{background:isPatientScene?"#1A0A10":C.surface,borderBottom:`1px solid ${isPatientScene?C.rose+"22":C.border}`,padding:"6px 12px",display:"flex",alignItems:"center",gap:5,flexShrink:0,transition:"all 0.5s"}}>
                  {["#FF5F57","#FEBC2E","#28C840"].map((c,i)=><div key={i} style={{width:8,height:8,borderRadius:"50%",background:c}}/>)}
                  <span style={{marginLeft:8,fontSize:10,fontFamily:"'JetBrains Mono',monospace",color:C.dim}}>
                    {isPatientScene?"care-companion · patient":"cbk · "+scene.time}
                  </span>
                  <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:4}}>
                    <div style={{width:5,height:5,borderRadius:"50%",background:isPatientScene?C.rose:C.green,animation:"blink 2s infinite"}}/>
                    <span style={{fontSize:9,color:C.dim}}>{isPatientScene?"private":"live"}</span>
                  </div>
                </div>
                <div style={{flex:1,padding:10,overflow:"auto",minHeight:0}}>
                  <Mockup/>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button className="cl" onClick={()=>go(active+1)}
          style={{width:44,background:"transparent",border:"none",color:active<SCENES.length-1?C.mist:C.dim,fontSize:28,cursor:active<SCENES.length-1?"pointer":"default",flexShrink:0}}>›</button>
      </div>

      {/* TIMELINE FOOTER */}
      <div style={{background:C.void,borderTop:`1px solid ${C.border}`,padding:"8px 24px",display:"flex",alignItems:"center",gap:0,flexShrink:0,overflowX:"auto"}}>
        {SCENES.map((s,i)=>(
          <div key={s.id} style={{display:"flex",alignItems:"center",flex:i<SCENES.length-1?1:0,minWidth:i<SCENES.length-1?40:0}}>
            <div className="cl" onClick={()=>go(i)} style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
              <div style={{
                width:active===i?12:8,height:active===i?12:8,
                borderRadius:"50%",
                background:active===i?s.colour:i<active?s.colour+"55":C.dim,
                border:active===i?`2px solid ${s.colour}`:"none",
                transition:"all 0.3s",
                boxShadow:s.id==="s2"&&active===i?`0 0 8px ${s.colour}88`:"none",
              }}/>
              <div style={{fontSize:8,color:active===i?s.colour:C.dim,fontFamily:"'JetBrains Mono',monospace",whiteSpace:"nowrap"}}>{s.time}</div>
            </div>
            {i<SCENES.length-1&&<div style={{flex:1,height:1,background:i<active?SCENES[i].colour+"44":C.border,margin:"0 3px 14px",transition:"background 0.5s"}}/>}
          </div>
        ))}
      </div>
    </div>
  );
}
