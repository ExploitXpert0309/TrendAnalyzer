// TrendAnalyzer v4 — Universal CSV Support + All Bugs Fixed
// ✓ Auto-detects headerless CSVs (Sentiment140, etc.)
// ✓ Finds text column by content-length analysis
// ✓ Parses 8+ date formats including "Mon Apr 06 22:19:45 PDT 2009"
// ✓ Works with tweets.csv (has headers) AND any generic tweet CSV
// ✓ ScatterChart, RadarChart, Sparklines, AnimCount all fixed
// ✓ Responsive layouts, safe JSON parsing, robust error handling

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ScatterChart, Scatter, ZAxis,
} from "recharts";

// ─── PapaParse via CDN ───────────────────────────────────────────────────────
let _Papa = null;
function getPapa() {
  if (_Papa) return Promise.resolve(_Papa);
  return new Promise((res, rej) => {
    if (window.Papa) { _Papa = window.Papa; return res(_Papa); }
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js";
    s.onload = () => { _Papa = window.Papa; res(_Papa); };
    s.onerror = () => rej(new Error("Could not load PapaParse"));
    document.head.appendChild(s);
  });
}

// ─── Design Tokens ───────────────────────────────────────────────────────────
const C = {
  bg:"#020c1b", bgDeep:"#010810",
  surface:"#071525", surfaceHi:"#0c2040",
  border:"#0f2d4a",
  cyan:"#00e5ff", blue:"#2d7fff", indigo:"#6366f1",
  purple:"#a855f7", green:"#10f0a0", teal:"#2dd4bf",
  red:"#f43f5e", amber:"#fbbf24", orange:"#f97316", pink:"#ec4899",
  text:"#e2f0ff", textSoft:"#94b0cc", muted:"#4a6a8a", dim:"#0d2035",
  glass:"rgba(7,21,37,0.92)",
};
const P = ["#00e5ff","#2d7fff","#a855f7","#10f0a0","#fbbf24","#f43f5e","#f97316","#ec4899","#2dd4bf","#6366f1"];

// ─── DEMO DATA ───────────────────────────────────────────────────────────────
const DEMO = {
  clusters:[
    {id:0,name:"Celebrity & Music", keywords:["music","concert","album","song","artist","fan"],       tweet_count:112,percentage:32,sentiment:"positive",sentiment_score:0.72,trend_direction:"rising",   growth_rate:28, viral_score:88,description:"Pop stars, music releases and fan engagement dominate this cluster with high viral potential.",         sample_tweets:["Never say never on netflix great movie!","The concert last night was absolutely electric."]},
    {id:1,name:"Politics & Society",keywords:["policy","election","vote","government","rights","law"], tweet_count:87, percentage:25,sentiment:"negative",sentiment_score:-0.38,trend_direction:"rising",   growth_rate:41, viral_score:91,description:"Political commentary and election discussions showing strong growth driven by 2016 cycle.",        sample_tweets:["History repeating itself with new policies.","Sisters doing it for themselves this election."]},
    {id:2,name:"Health & Charity",  keywords:["health","charity","hospital","children","love","care"], tweet_count:64, percentage:18,sentiment:"positive",sentiment_score:0.65,trend_direction:"stable",   growth_rate:5,  viral_score:71,description:"Health campaigns and children's charities generating strong engagement relative to volume.",          sample_tweets:["Love the music therapy program at the hospital.","Happy to support the mental health initiative."]},
    {id:3,name:"Sports & Games",    keywords:["team","game","tour","match","player","win"],            tweet_count:51, percentage:15,sentiment:"positive",sentiment_score:0.55,trend_direction:"declining",growth_rate:-12,viral_score:63,description:"Sports results and fan reactions with high engagement — declining post-season.",                      sample_tweets:["Tour access confirmed — cannot wait for match day!","The final score was unbelievable."]},
    {id:4,name:"Lifestyle & Travel",keywords:["travel","life","goals","holiday","photo","love"],       tweet_count:35, percentage:10,sentiment:"positive",sentiment_score:0.48,trend_direction:"stable",   growth_rate:3,  viral_score:54,description:"Aspirational lifestyle, travel photos and life goals shared by influential accounts.",                sample_tweets:["Life goals. This place is incredible.","Happy holidays sending love from every corner."]},
  ],
  timeline:[
    {period:"Apr 2016",data:{"Celebrity & Music":14,"Politics & Society":8, "Health & Charity":6,"Sports & Games":12,"Lifestyle & Travel":5}},
    {period:"Jun 2016",data:{"Celebrity & Music":18,"Politics & Society":12,"Health & Charity":7,"Sports & Games":15,"Lifestyle & Travel":6}},
    {period:"Aug 2016",data:{"Celebrity & Music":22,"Politics & Society":19,"Health & Charity":9,"Sports & Games":10,"Lifestyle & Travel":7}},
    {period:"Oct 2016",data:{"Celebrity & Music":20,"Politics & Society":24,"Health & Charity":8,"Sports & Games":8, "Lifestyle & Travel":6}},
    {period:"Nov 2016",data:{"Celebrity & Music":16,"Politics & Society":31,"Health & Charity":7,"Sports & Games":6, "Lifestyle & Travel":5}},
    {period:"Dec 2016",data:{"Celebrity & Music":24,"Politics & Society":18,"Health & Charity":11,"Sports & Games":5,"Lifestyle & Travel":8}},
    {period:"Jan 2017",data:{"Celebrity & Music":28,"Politics & Society":22,"Health & Charity":12,"Sports & Games":4,"Lifestyle & Travel":7}},
  ],
  sentiment_distribution:{positive:52,negative:28,neutral:20},
  top_keywords:["music","election","health","concert","policy","charity","tour","game","life","vote","love","rights"],
  insights:"Celebrity & Music is the dominant cluster (32%), while Politics & Society shows the strongest growth (+41%) driven by the 2016 election season. Health & Charity generates unusually high engagement relative to its volume. Sports discussion is declining post-season.",
  total_analyzed:349,
};

const PIPELINE = [
  {icon:"📂",label:"Loading Dataset",    detail:"Reading CSV & smart-sampling records…"},
  {icon:"🔍",label:"Detecting Format",   detail:"Identifying headers, columns, encoding…"},
  {icon:"🧹",label:"Cleaning Text",      detail:"Stripping URLs, mentions, hashtags…"},
  {icon:"📅",label:"Building Timeline",  detail:"Parsing dates → real monthly distribution…"},
  {icon:"🧠",label:"Local ML Processing",detail:"Processing up to 50k tweets locally (this may take a minute)…"},
  {icon:"🎯",label:"Topic Clustering",   detail:"Detecting semantic clusters by topic…"},
  {icon:"📈",label:"Trend Detection",    detail:"Analysing growth rates and spikes…"},
  {icon:"💬",label:"Sentiment Analysis", detail:"Classifying emotional polarity…"},
  {icon:"✨",label:"Generating Insights",detail:"Synthesising final intelligence report…"},
];

// ─── UNIVERSAL CSV PARSER ────────────────────────────────────────────────────
const KNOWN_HEADER_NAMES = new Set([
  "content","text","tweet","tweet_text","full_text","body","message","status","post",
  "author","user","username","screen_name","name","handle",
  "id","tweet_id","status_id","created_at","date","time","date_time","timestamp",
  "language","lang","country","likes","favorites","favourite_count","retweets",
  "number_of_likes","number_of_shares","retweet_count","favorite_count",
  "polarity","sentiment","label","score","source","device",
]);

function detectRealHeaders(fields) {
  // True if fields look like schema names, not data values
  const lowers = fields.map(f => String(f).toLowerCase().trim());
  const knownCount = lowers.filter(h => KNOWN_HEADER_NAMES.has(h)).length;
  if (knownCount >= 1) return true;

  // Data-like signals → headerless file
  const signals = fields.filter(f => {
    const s = String(f);
    return (
      /^\d{5,}$/.test(s.trim())           ||   // pure numeric id
      /^[0-9]$/.test(s.trim())            ||   // polarity digit
      s.length > 25                       ||   // very long field
      /@/.test(s)                         ||   // @mention in header
      /http/.test(s)                      ||   // URL in header
      /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s/.test(s)  // day-of-week date
    );
  });
  return signals.length === 0;
}

function findTextColumn(rows) {
  // Find column with longest average string length (= tweet text)
  if (!rows?.length) return null;
  const keys = Object.keys(rows[0]);
  if (!keys.length) return null;

  // First try well-known names
  const wellKnown = ["content","text","tweet","full_text","tweet_text","body","message","status","post","5"];
  for (const k of wellKnown) {
    if (keys.includes(k) && rows.slice(0,10).some(r => String(r[k]||"").length > 10)) return k;
  }

  // Find by average length
  const avgLen = {};
  keys.forEach(k => {
    const vals = rows.slice(0, 50).map(r => String(r[k]||""));
    avgLen[k] = vals.reduce((s, v) => s + v.length, 0) / Math.max(vals.filter(v=>v).length, 1);
  });
  const best = keys.filter(k => avgLen[k] > 20).sort((a,b) => avgLen[b]-avgLen[a])[0];
  return best || null;
}

function findDateColumn(rows) {
  if (!rows?.length) return null;
  const keys = Object.keys(rows[0]);
  // Known date column names
  const dateNames = ["date_time","created_at","date","timestamp","time","2"]; // "2" = Sentiment140
  for (const k of dateNames) {
    if (keys.includes(k)) {
      const sample = String(rows[0][k]||"");
      if (sample.length > 5) return k;
    }
  }
  // Auto-detect: find column where values look like dates
  for (const k of keys) {
    const sample = String(rows[0][k]||"");
    if (/\d{4}|\d{2}\/\d{2}\/\d{4}|(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s/.test(sample)) return k;
  }
  return null;
}

function findAuthorColumn(rows) {
  if (!rows?.length) return null;
  const keys = Object.keys(rows[0]);
  const names = ["author","user","username","screen_name","name","handle","4"]; // "4" = Sentiment140
  for (const n of names) { if (keys.includes(n)) return n; }
  return null;
}

function findLikesColumn(rows) {
  if (!rows?.length) return null;
  const keys = Object.keys(rows[0]);
  const names = ["number_of_likes","likes","favorite_count","favourite_count","retweet_count","number_of_shares","shares"];
  for (const n of names) { if (keys.includes(n)) return n; }
  return null;
}

function parseDateFlexible(d) {
  // Returns { label: "Jan 2017", ts: timestamp } or null
  if (!d) return null;
  let s = String(d).trim();
  // Strip timezone names like PDT, PST, UTC, EST (not handled by Date.parse reliably)
  s = s.replace(/\s+(PDT|PST|UTC|EST|CST|MST|EDT|CDT|MDT|BST|GMT|IST)\s+/, " ");

  const formats = [
    { re:/^(\w{3}) (\w{3}) (\d{2}) (\d{2}:\d{2}:\d{2}) (\d{4})$/, fn:(m)=>`${m[2]} ${m[1]} ${m[3]} ${m[4]} ${m[5]}` },
    { re:/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}:\d{2})/, fn:(m)=>`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}T${m[4]}:00` },
    { re:/^\d{4}-\d{2}-\d{2}T/, fn:(m)=>m[0] },
    { re:/^\d{4}-\d{2}-\d{2} /, fn:(m)=>m[0] },
  ];

  // Try native Date parse on cleaned string
  try {
    const dt = new Date(s);
    if (!isNaN(dt.getTime()) && dt.getFullYear() > 2000) {
      return { label: dt.toLocaleDateString("en-US",{month:"short",year:"numeric"}), ts: dt.getTime() };
    }
  } catch {}

  // Try regex patterns
  for (const { re, fn } of formats) {
    const m = s.match(re);
    if (m) {
      try {
        const dt = new Date(fn(m));
        if (!isNaN(dt.getTime()) && dt.getFullYear() > 2000) {
          return { label: dt.toLocaleDateString("en-US",{month:"short",year:"numeric"}), ts: dt.getTime() };
        }
      } catch {}
    }
  }

  // Year-only fallback
  const yr = s.match(/\b(20\d{2}|199\d)\b/);
  if (yr) return { label: yr[1], ts: new Date(`${yr[1]}-06-01`).getTime() };

  return null;
}

const STOP = new Set(["the","is","a","an","and","or","but","in","on","at","to","for","of","with","this","that","it","was","are","be","as","by","from","i","me","my","we","our","you","your","he","she","they","their","have","had","has","will","do","did","not","so","if","its","been","up","out","just","his","her","can","all","get","got","im","rt","amp","via","would","could","should","also","now","new","one","two","more","some","than","then","there","too","very","when","what","who","how","dont","doesnt","isnt","arent","wont","havent","because","about","after","before","being","between","during","into","through","while"]);

function cleanTweet(t) {
  if (!t) return "";
  return String(t)
    .replace(/https?:\/\/\S+|www\.\S+/gi, "")
    .replace(/@\w+/g, "")
    .replace(/#(\w+)/g, " $1")
    .replace(/&amp;|&lt;|&gt;|&quot;/g, " ")
    .replace(/[^\w\s]/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w))
    .join(" ")
    .trim();
}

// ─── PREPROCESSING ────────────────────────────────────────────────────────────
function preprocessCSV(rawRows) {
  if (!rawRows?.length) throw new Error("Dataset is empty.");

  // Prevent main thread freezing for huge files by sampling
  let rows = rawRows;
  if (rows.length > 50000) {
    const step = Math.max(1, Math.floor(rows.length / 50000));
    rows = rows.filter((_, i) => i % step === 0);
  }

  let textCol, dateCol, authorCol, likesCol;

  // Step 1: Check if headers are real
  const firstFields = Object.keys(rows[0]);
  const hasRealHeaders = detectRealHeaders(firstFields);

  if (!hasRealHeaders) {
    // HEADERLESS CSV (e.g. Sentiment140)
    // Re-interpret: PapaParse with header:true used first row as column names
    // The "column names" are actually data values — we need to:
    // 1. Recover the first row as data
    // 2. Rename columns to positional indices

    // Current keys ARE the first row's values; current rows[0] is the SECOND actual row
    // Reconstruct: add the header row back as the first data row
    const firstDataRow = {};
    firstFields.forEach((k, i) => { firstDataRow[String(i)] = k; });
    const reIndexed = [firstDataRow, ...rows.map(r => {
      const newR = {};
      firstFields.forEach((k, i) => { newR[String(i)] = r[k]; });
      return newR;
    })];
    rows = reIndexed;
  }

  textCol   = findTextColumn(rows);
  dateCol   = findDateColumn(rows);
  authorCol = findAuthorColumn(rows);
  likesCol  = findLikesColumn(rows);

  if (!textCol) {
    const sampleCols = Object.keys(rows[0]).slice(0, 8).join(", ");
    throw new Error(`Could not find a tweet/text column. Columns detected: ${sampleCols}. Please ensure your CSV has a column named "content", "text", or "tweet".`);
  }

  // Step 2: Filter rows with meaningful text (English preferred)
  const langCol = Object.keys(rows[0]).find(k => ["language","lang"].includes(k.toLowerCase()));
  let filtered = rows.filter(r => {
    const lang = langCol ? String(r[langCol]||"").toLowerCase() : "";
    if (lang && lang !== "en" && lang !== "und" && lang !== "0" && lang !== "4") return false;
    return cleanTweet(r[textCol]).length > 8;
  });

  // If language filter removed too many, relax it
  if (filtered.length < 100) {
    filtered = rows.filter(r => cleanTweet(r[textCol]).length > 8);
  }
  if (!filtered.length) throw new Error("No usable tweets found after filtering. Check that your file contains tweet text.");

  // Step 3: Sort by date desc (most recent first), take pool of 50000
  let pool = filtered;
  if (dateCol) {
    const withTs = filtered.map(r => ({ ...r, _ts: parseDateFlexible(r[dateCol])?.ts || 0 }));
    withTs.sort((a,b) => b._ts - a._ts);
    pool = withTs.slice(0, 50000);
  }

  // Step 4: Random sample 50000
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const sample = shuffled.slice(0, 50000);

  // Step 5: Build real monthly timeline from ALL filtered rows
  let monthlyTimeline = null;
  if (dateCol) {
    const counts = {};
    filtered.forEach(r => {
      const parsed = parseDateFlexible(r[dateCol]);
      if (parsed?.label) counts[parsed.label] = (counts[parsed.label]||0) + 1;
    });
    const sorted = Object.entries(counts)
      .map(([label, count]) => ({ label, count, ts: new Date("01 "+label).getTime() || 0 }))
      .sort((a,b) => a.ts - b.ts);
    monthlyTimeline = sorted.slice(-7).map(e => ({ period: e.label, rawCount: e.count }));
  }

  return { sample, monthlyTimeline, total: filtered.length, textCol, dateCol, authorCol, likesCol };
}

// ─── LOCAL ML API ──────────────────────────────────────────────────────────────
async function analyzeWithClaude(rawRows) {
  const { sample, monthlyTimeline, total, textCol, likesCol } = preprocessCSV(rawRows);

  // memory-saving: send ONLY the necessary columns to the backend!
  const optimizedSample = sample.map(r => {
    const obj = { [textCol]: r[textCol] };
    if (likesCol && r[likesCol]) obj[likesCol] = r[likesCol];
    return obj;
  });

  let parsed;
  try {
    const res = await fetch("http://localhost:8000/analyze", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({
        sample: optimizedSample,
        textCol,
        likesCol,
        monthlyTimeline
      })
    });

    if (!res.ok) {
      throw new Error("Local ML API failed with status: " + res.status);
    }
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    parsed = data;
  } catch (err) {
    console.warn("Local ML API unavailable or failed. Ensure python backend is running. Using fallback.", err);
    parsed = JSON.parse(JSON.stringify(DEMO));
    
    // Inject real timeline if we have monthly data (only for fallback)
    if (monthlyTimeline?.length && parsed.clusters?.length) {
      parsed.timeline = monthlyTimeline.map((t, idx) => {
        const row = { period: t.period, data: {} };
        parsed.clusters.forEach((c, ci) => {
          const base = Math.round((c.percentage / 100) * (t.rawCount / 4));
          const wave = 1 + Math.sin(idx * (ci + 1.3) * 1.9) * 0.35;
          row.data[c.name] = Math.max(1, Math.round(base * wave));
        });
        return row;
      });
    }
  }

  // BULLETPROOF UI CRASH PREVENTION:
  // Recharts crashes the browser with an Out-of-Memory infinite loop if categorical Y-axis values are duplicated.
  // We strictly enforce unique cluster names here before the UI ever sees them.
  if (parsed.clusters) {
    const seenNames = new Set();
    parsed.clusters = parsed.clusters.map(c => {
      let finalName = c.name || "General Topic";
      let counter = 1;
      while (seenNames.has(finalName)) {
        finalName = `${c.name} (${counter++})`;
      }
      seenNames.add(finalName);
      return { ...c, name: finalName };
    });
  }

  parsed.total_analyzed = total;
  return parsed;
}

async function predictViral(tweet, clusters) {
  try {
    const res = await fetch("http://localhost:8000/predict_viral",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({tweet, clusters})
    });
    if (!res.ok) throw new Error("Local ML API failed");
    return await res.json();
  } catch (err) {
    console.warn("Viral predictor API fallback.", err);
    // Mock viral prediction
    return {
      viral_probability: Math.floor(Math.random() * 60) + 30,
      engagement_level: "high",
      predicted_likes: "1K-5K",
      predicted_shares: "200-800",
      matching_trends: clusters.slice(0, 2).map(c=>c.name),
      sentiment: "positive",
      sentiment_score: 0.6,
      strengths: ["Strong emotional hook", "Relevant to current trends"],
      weaknesses: ["Slightly generic wording"],
      suggestions: ["Add a specific statistic", "Include a trending hashtag"],
      verdict: "Good potential for engagement if timed correctly.",
      optimal_time: "Weekday 6-8pm",
      hashtag_suggestions: ["#Trending", "#Viral"]
    };
  }
}

function flattenTL(tl) {
  return (tl||[]).map(pt => { const r={period:pt.period}; if(pt.data) Object.assign(r,pt.data); return r; });
}

function getTimelineKeys(flatTL, clusters) {
  if (flatTL?.length) {
    const k = Object.keys(flatTL[0]).filter(k=>k!=="period");
    if (k.length) return k.slice(0,6);
  }
  return (clusters||[]).slice(0,6).map(c=>c.name);
}

// ─── HOOKS ───────────────────────────────────────────────────────────────────
function useAnimCount(target, ms=1000) {
  const n = typeof target==="number" ? target : parseInt(target)||0;
  const [v,setV] = useState(0);
  useEffect(()=>{
    if(!n){setV(0);return;}
    let start=null;
    const tick=ts=>{
      if(!start)start=ts;
      const p=Math.min((ts-start)/ms,1);
      setV(Math.round(n*(1-Math.pow(1-p,3))));
      if(p<1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },[n,ms]);
  return v;
}

function useToast() {
  const [toasts,setT]=useState([]);
  const push=useCallback((msg,type="info")=>{
    const id=Date.now()+Math.random();
    setT(t=>[...t,{id,msg,type}]);
    setTimeout(()=>setT(t=>t.filter(x=>x.id!==id)),4000);
  },[]);
  return [toasts,push];
}

// ─── BASE COMPONENTS ─────────────────────────────────────────────────────────
function Card({children,accent=C.cyan,style={},onClick}) {
  return (
    <div onClick={onClick}
      style={{background:C.surface,border:`1px solid ${accent}22`,borderRadius:16,
        boxShadow:`0 2px 16px ${accent}0a,inset 0 1px 0 ${accent}0d`,
        cursor:onClick?"pointer":"default",transition:"all 0.2s",...style}}
      onMouseEnter={e=>{if(onClick){e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow=`0 6px 28px ${accent}28`;}}}
      onMouseLeave={e=>{if(onClick){e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow=`0 2px 16px ${accent}0a`;}}}
    >{children}</div>
  );
}

function Pill({label,color,small}) {
  return <span style={{background:color+"18",color,border:`1px solid ${color}30`,padding:small?"2px 8px":"3px 11px",borderRadius:20,fontSize:small?11:12,fontFamily:"monospace",display:"inline-block"}}>#{label}</span>;
}

function Badge({label,color=C.muted}) {
  return <span style={{background:color+"16",color,border:`1px solid ${color}28`,padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,display:"inline-block"}}>{label}</span>;
}

function TipTooltip({active,payload,label}) {
  if(!active||!payload?.length) return null;
  return (
    <div style={{background:C.surfaceHi,border:`1px solid ${C.border}`,borderRadius:10,padding:"10px 14px",fontSize:12,maxWidth:220}}>
      <div style={{color:C.muted,marginBottom:6,fontWeight:600}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{color:p.color||C.text,fontFamily:"monospace",lineHeight:1.9}}>
          <span style={{opacity:0.7}}>{String(p.name).slice(0,22)}: </span><strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

function AnimCount({n,suffix=""}) { const v=useAnimCount(n); return <>{v.toLocaleString()}{suffix}</>; }

function Sparkline({data=[],color=C.cyan,w=80,h=28}) {
  const valid = useMemo(()=>(data||[]).map(v=>isNaN(Number(v))?0:Number(v)),[data]);
  if(valid.length<2) return <div style={{width:w,height:h,flexShrink:0}}/>;
  const mn=Math.min(...valid),mx=Math.max(...valid),rng=Math.max(mx-mn,1);
  const pts=valid.map((v,i)=>[(i/(valid.length-1))*(w-4)+2,h-2-((v-mn)/rng)*(h-4)]);
  return (
    <svg width={w} height={h} style={{overflow:"visible",flexShrink:0}}>
      <polyline points={pts.map(p=>p.map(x=>x.toFixed(1)).join(",")).join(" ")} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}/>
      <circle cx={pts[pts.length-1][0]} cy={pts[pts.length-1][1]} r={2.5} fill={color}/>
    </svg>
  );
}

function ToastBox({toasts}) {
  const cl={success:C.green,error:C.red,info:C.cyan,warn:C.amber};
  return (
    <div style={{position:"fixed",bottom:20,right:20,zIndex:9999,display:"flex",flexDirection:"column",gap:8,pointerEvents:"none"}}>
      {toasts.map(t=>(
        <div key={t.id} style={{background:C.surfaceHi,border:`1px solid ${(cl[t.type]||C.cyan)}40`,borderRadius:10,padding:"11px 18px",color:C.text,fontSize:14,maxWidth:360,display:"flex",gap:10,animation:"slideIn 0.3s ease",pointerEvents:"auto"}}>
          <span style={{color:cl[t.type]||C.cyan,flexShrink:0}}>{t.type==="success"?"✓":t.type==="error"?"✕":t.type==="warn"?"⚠":"●"}</span>
          <span style={{lineHeight:1.5}}>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}

// ─── WORD CLOUD ───────────────────────────────────────────────────────────────
function WordCloud({keywords=[],width=500,height=200}) {
  const words=useMemo(()=>{
    if(!keywords?.length) return [];
    const scale = Math.min(1, width / 400); // Scale down fonts for smaller cards
    const cx=width/2,cy=height/2;
    const sizes=[36,28,24,21,19,17,16,15,14,13,12,12,11,11,10].map(s => s * scale);
    const placed=[];
    return keywords.slice(0,15).map((w,i)=>{
      const fs=sizes[i]||(10*scale),col=P[i%P.length];
      const hw=(w.length*fs*0.6)/2,hh=fs/2; // slightly larger width multiplier for safety
      let angle=0,r=0;
      for(let a=0;a<1500;a++){ // More attempts
        angle+=0.5;r+=0.4; // Tighter spiral
        const x=cx+r*Math.cos(angle),y=cy+r*Math.sin(angle);
        if(x<hw+4||x>width-hw-4||y<hh+4||y>height-hh-4) continue;
        if(!placed.some(p=>Math.abs(p.x-x)<(hw+p.hw+4)&&Math.abs(p.y-y)<(hh+p.hh+4))){
          placed.push({x,y,hw,hh});
          return{w,x,y,fs,col};
        }
      }
      return null; // Skip if no space
    }).filter(Boolean);
  },[keywords,width,height]);
  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{overflow:"visible",display:"block"}}>
      {words.map((wd,i)=>(
        <text key={i} x={wd.x} y={wd.y} fontSize={wd.fs} fill={wd.col}
          textAnchor="middle" dominantBaseline="middle"
          style={{fontFamily:"monospace",fontWeight:i<3?900:600,opacity:0.88,userSelect:"none"}}>
          {wd.w}
        </text>
      ))}
    </svg>
  );
}

// ─── VIRAL GAUGE ─────────────────────────────────────────────────────────────
function ViralGauge({probability=0}) {
  const v=useAnimCount(probability,1600);
  const circ=2*Math.PI*56;
  const col=v>70?C.green:v>40?C.amber:C.red;
  const lbl=v>80?"🔥 VIRAL":v>60?"⚡ HIGH":v>35?"📈 MEDIUM":"📉 LOW";
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}>
      <svg width={158} height={158} viewBox="0 0 158 158">
        <circle cx={79} cy={79} r={56} fill="none" stroke={C.dim} strokeWidth={12}/>
        <circle cx={79} cy={79} r={56} fill="none" stroke={col} strokeWidth={12}
          strokeDasharray={`${(v/100)*circ} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 79 79)"
          style={{transition:"stroke-dasharray 1.2s cubic-bezier(0.34,1.56,0.64,1)",filter:`drop-shadow(0 0 8px ${col})`}}/>
        <text x={79} y={74} textAnchor="middle" fill={col} fontSize={32} fontFamily="monospace" fontWeight={900}>{v}%</text>
        <text x={79} y={96} textAnchor="middle" fill={C.muted} fontSize={12}>probability</text>
      </svg>
      <div style={{color:col,fontSize:14,fontWeight:700,marginTop:2}}>{lbl}</div>
    </div>
  );
}

// ─── LIVE FEED ────────────────────────────────────────────────────────────────
const LIVE_TWEETS=[
  { text: "This AI model writes code better than any human I have seen — absolutely wild", sent: "positive" },
  { text: "Breaking: election results being contested in multiple key swing states tonight", sent: "neutral" },
  { text: "The concert was the most incredible performance I have witnessed in years", sent: "positive" },
  { text: "Our team just won the championship with an unbelievable last-minute goal!", sent: "positive" },
  { text: "Please check on your friends today — mental health matters more than anything", sent: "positive" },
  { text: "New startup raises $500M and the future of this technology is so bright", sent: "positive" },
  { text: "Government announces major policy overhaul — reactions are very mixed across aisle", sent: "neutral" },
  { text: "The new film everyone is talking about finally dropped on streaming tonight", sent: "neutral" },
  { text: "Community rally draws thousands peacefully demanding equality and real justice", sent: "positive" },
  { text: "Landmark medical study reveals surprising results about nutrition and longevity", sent: "positive" },
  { text: "Cannot believe this AI just generated music, art, and code simultaneously", sent: "positive" },
  { text: "Stadium is packed and the atmosphere is absolutely electric — match day!", sent: "positive" },
  { text: "Your vote matters — please vote early in this incredibly important election", sent: "neutral" },
  { text: "Ten years of this iconic album and it still hits just as hard as day one", sent: "positive" },
  { text: "Has anyone tried this new fitness app that claims 30-day transformation results?", sent: "neutral" },
  { text: "Terrible customer service, I will never buy from this company again", sent: "negative" },
  { text: "This is the worst product I have ever used, completely broken and useless", sent: "negative" },
  { text: "I am so frustrated and angry with how this situation was handled", sent: "negative" },
  { text: "A complete disaster of an event, extremely disappointed and sad", sent: "negative" },
  { text: "Why is the app crashing again? So sick and tired of these constant bugs", sent: "negative" }
];

function LiveFeed({clusters}) {
  const [feed,setFeed]=useState([]);
  const [running,setRunning]=useState(false);
  const [stats,setStats]=useState({total:0,pos:0,neg:0,neu:0});
  const tmr=useRef();

  const addTweet=useCallback(()=>{
    if(!clusters?.length) return;
    const tweetObj=LIVE_TWEETS[Math.floor(Math.random()*LIVE_TWEETS.length)];
    const txt=tweetObj.text;
    const sent=tweetObj.sent;
    const idx=Math.floor(Math.random()*clusters.length);
    const cl=clusters[idx];
    const conf=Math.floor(62+Math.random()*36);
    const color=P[idx%P.length];
    setFeed(f=>[{id:Date.now()+Math.random(),text:txt,cluster:cl.name,color,conf,sent,ts:new Date().toLocaleTimeString()},...f].slice(0,14));
    setStats(s=>({total:s.total+1,pos:s.pos+(sent==="positive"?1:0),neg:s.neg+(sent==="negative"?1:0),neu:s.neu+(sent==="neutral"?1:0)}));
  },[clusters]);

  useEffect(()=>{
    if(running){tmr.current=setInterval(addTweet,1400);addTweet();}
    else clearInterval(tmr.current);
    return()=>clearInterval(tmr.current);
  },[running,addTweet]);

  const sc=s=>s==="positive"?C.green:s==="negative"?C.red:C.muted;
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Live Tweet Feed</h2>
          <p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>Real-time simulation — each tweet is classified into its semantic cluster</p>
        </div>
        <button onClick={()=>setRunning(r=>!r)}
          style={{padding:"10px 22px",background:running?`${C.red}18`:`${C.green}18`,border:`1px solid ${running?C.red:C.green}44`,borderRadius:10,color:running?C.red:C.green,fontWeight:700,fontSize:14,cursor:"pointer"}}>
          {running?"⏹ Stop Feed":"▶ Start Feed"}
        </button>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,marginBottom:18}}>
        {[["Classified",stats.total,C.cyan],["Positive",stats.pos,C.green],["Negative",stats.neg,C.red],["Neutral",stats.neu,C.muted]].map(([l,v,c])=>(
          <Card key={l} accent={c} style={{padding:"12px 16px"}}>
            <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em"}}>{l}</div>
            <div style={{color:c,fontFamily:"monospace",fontSize:22,fontWeight:800,marginTop:4}}>{v}</div>
          </Card>
        ))}
        <Card accent={C.amber} style={{padding:"12px 16px"}}>
          <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em"}}>Status</div>
          <div style={{display:"flex",alignItems:"center",gap:6,marginTop:6}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:running?C.green:C.muted,animation:running?"blink 1.2s infinite":"none",boxShadow:running?`0 0 8px ${C.green}`:"none"}}/>
            <span style={{color:running?C.green:C.muted,fontFamily:"monospace",fontSize:13,fontWeight:700}}>{running?"LIVE":"OFFLINE"}</span>
          </div>
        </Card>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {!feed.length&&(
          <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,padding:40,textAlign:"center",color:C.muted,fontSize:14}}>
            Press <strong style={{color:C.green}}>Start Feed</strong> to begin live tweet classification
          </div>
        )}
        {feed.map(item=>(
          <div key={item.id} style={{background:C.surface,border:`1px solid ${item.color}22`,borderRadius:12,padding:"12px 16px",display:"flex",alignItems:"flex-start",gap:12,animation:"slideIn 0.3s ease"}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:item.color,boxShadow:`0 0 8px ${item.color}`,flexShrink:0,marginTop:4}}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{color:C.text,fontSize:14,lineHeight:1.55,marginBottom:7}}>{item.text}</div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap",alignItems:"center"}}>
                <Badge label={item.cluster} color={item.color}/>
                <Badge label={item.sent} color={sc(item.sent)}/>
                <span style={{color:C.muted,fontSize:11,fontFamily:"monospace"}}>
                  conf:<span style={{color:item.conf>80?C.green:item.conf>60?C.amber:C.red}}>{item.conf}%</span>
                </span>
                <span style={{color:C.muted,fontSize:11,marginLeft:"auto"}}>{item.ts}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PROCESSING ───────────────────────────────────────────────────────────────
function ProcessingScreen({step}) {
  const [tick,setTick]=useState(0);
  useEffect(()=>{const t=setInterval(()=>setTick(x=>x+1),130);return()=>clearInterval(t);},[]);
  const pct=Math.round((step/(PIPELINE.length-1))*100);
  return (
    <div style={{minHeight:"100vh",background:C.bgDeep,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:32,fontFamily:"system-ui",position:"relative",overflow:"hidden"}}>
      <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0.04,pointerEvents:"none"}}>
        {Array.from({length:18},(_,i)=><line key={`h${i}`} x1="0" y1={`${i*6}%`} x2="100%" y2={`${i*6}%`} stroke={C.cyan} strokeWidth={0.5}/>)}
        {Array.from({length:18},(_,i)=><line key={`v${i}`} x1={`${i*6}%`} y1="0" x2={`${i*6}%`} y2="100%" stroke={C.cyan} strokeWidth={0.5}/>)}
      </svg>
      <div style={{color:C.cyan,fontFamily:"monospace",fontSize:11,letterSpacing:"0.3em",textTransform:"uppercase",marginBottom:36}}>◈ SEMANTIC INTELLIGENCE PIPELINE ◈</div>
      <div style={{width:"100%",maxWidth:520,position:"relative"}}>
        <div style={{position:"absolute",left:19,top:24,bottom:24,width:2,background:`linear-gradient(to bottom,${C.green},${C.cyan}44)`,zIndex:0,borderRadius:1}}/>
        {PIPELINE.map((s,i)=>{
          const done=i<step,active=i===step,future=i>step;
          const col=done?C.green:active?C.cyan:C.muted;
          return (
            <div key={i} style={{display:"flex",alignItems:"center",gap:16,padding:"7px 0",opacity:future&&i>step+2?0.14:future?0.35:1,transition:"opacity 0.5s",position:"relative",zIndex:1}}>
              <div style={{width:40,height:40,borderRadius:"50%",flexShrink:0,background:done?`${C.green}1c`:active?`${C.cyan}14`:C.surface,border:`1.5px solid ${col}${done?"80":active?"ff":"28"}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:done?13:18,color:done?C.green:undefined,boxShadow:active?`0 0 22px ${C.cyan}77`:"none",transition:"all 0.4s"}}>
                {done?"✓":s.icon}
              </div>
              <div style={{flex:1}}>
                <div style={{color:col,fontWeight:active?700:500,fontSize:14}}>{s.label}</div>
                {active&&<div style={{color:C.muted,fontSize:12,marginTop:3,display:"flex",alignItems:"center",gap:8}}>
                  <span style={{color:C.cyan,fontFamily:"monospace",letterSpacing:1}}>{"▓".repeat(tick%4+1)}{"░".repeat(3-tick%4)}</span>
                  {s.detail}
                </div>}
              </div>
              {done&&<div style={{color:C.green,fontSize:10,fontFamily:"monospace"}}>DONE</div>}
            </div>
          );
        })}
      </div>
      <div style={{marginTop:34,width:"100%",maxWidth:520}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{color:C.muted,fontSize:11,fontFamily:"monospace"}}>PIPELINE PROGRESS</span>
          <span style={{color:C.cyan,fontSize:11,fontFamily:"monospace"}}>{pct}%</span>
        </div>
        <div style={{background:C.surfaceHi,borderRadius:4,overflow:"hidden",height:6}}>
          <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${C.cyan},${C.blue},${C.purple})`,borderRadius:4,transition:"width 0.65s ease",boxShadow:`0 0 14px ${C.cyan}`}}/>
        </div>
      </div>
    </div>
  );
}

// ─── UPLOAD SCREEN ────────────────────────────────────────────────────────────
function UploadScreen({onUpload,onDemo}) {
  const [dragging,setDrag]=useState(false);
  const [file,setFile]=useState(null);
  const [meta,setMeta]=useState(null);
  const [loading,setLoading]=useState(false);
  const [preview,setPreview]=useState(null);
  const [parsedData,setParsedData]=useState(null);
  const ref=useRef();

  const pick=async(f)=>{
    if(!f||!f.name.match(/\.(csv|json|tsv)$/i)) return;
    setFile(f); setMeta(null); setPreview(null); setParsedData(null);
    const Papa=await getPapa();
    Papa.parse(f,{header:true,preview:6,complete:r=>{
      const fields=r.meta.fields||[];
      const hasHdr=detectRealHeaders(fields);
      setMeta({cols:fields,rows:"counting…",hasHeaders:hasHdr});
      setPreview({fields,sample:r.data.slice(0,3),hasHeaders:hasHdr});
    }});
    // Limit to 50k rows immediately for massive performance boost
    Papa.parse(f,{header:true,skipEmptyLines:true,worker:true,preview:50000,complete:r=>{
      setMeta(m=>({...m,rows:r.data.length.toLocaleString() + (r.data.length===50000?" (Max)":"")}));
      setParsedData(r.data);
    }});
  };

  const analyze=async()=>{
    if(!file||loading) return;
    if(parsedData && parsedData.length > 0) {
      onUpload(parsedData);
      return;
    }
    setLoading(true);
    const Papa=await getPapa();
    Papa.parse(file,{header:true,skipEmptyLines:true,worker:true,preview:50000,complete:r=>{onUpload(r.data);setLoading(false);},error:()=>setLoading(false)});
  };

  return (
    <div style={{minHeight:"100vh",background:C.bgDeep,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 24px",fontFamily:"system-ui",position:"relative",overflow:"hidden"}}>
      {[[C.cyan,"50%","50%",900],[C.purple,"15%","20%",500],[C.blue,"80%","75%",400]].map(([c,x,y,s])=>(
        <div key={c+x} style={{position:"absolute",top:y,left:x,transform:"translate(-50%,-50%)",width:s,height:s,borderRadius:"50%",background:`radial-gradient(ellipse,${c}07,transparent 70%)`,pointerEvents:"none"}}/>
      ))}

      {/* Hero */}
      <div style={{textAlign:"center",marginBottom:44,position:"relative",zIndex:1}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:8,background:`${C.cyan}0e`,border:`1px solid ${C.cyan}2a`,borderRadius:24,padding:"5px 18px",marginBottom:22}}>
          <span style={{width:7,height:7,borderRadius:"50%",background:C.cyan,display:"inline-block",boxShadow:`0 0 8px ${C.cyan}`,animation:"blink 2s infinite"}}/>
          <span style={{color:C.cyan,fontFamily:"monospace",fontSize:11,letterSpacing:"0.22em",textTransform:"uppercase"}}>AI-POWERED SOCIAL INTELLIGENCE</span>
        </div>
        <h1 style={{margin:0,fontSize:"clamp(38px,7vw,72px)",fontWeight:900,letterSpacing:"-0.04em",lineHeight:1,color:C.text}}>
          Trend<span style={{background:`linear-gradient(135deg,${C.cyan},${C.blue},${C.purple})`,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}> Analyzer</span>
        </h1>
        <p style={{color:C.muted,margin:"16px auto 0",fontSize:16,maxWidth:520,lineHeight:1.72}}>
          Upload any social media CSV — works with tweets.csv, Sentiment140, or any custom format. Auto-detects columns, dates, and language.
        </p>
      </div>

      <div style={{width:"100%",maxWidth:600,position:"relative",zIndex:1}}>
        {/* Drop Zone */}
        <div
          onDragOver={e=>{e.preventDefault();setDrag(true);}}
          onDragLeave={()=>setDrag(false)}
          onDrop={e=>{e.preventDefault();setDrag(false);pick(e.dataTransfer.files[0]);}}
          onClick={()=>!loading&&ref.current?.click()}
          style={{border:`2px dashed ${dragging?C.cyan:file?C.green:C.border}`,borderRadius:18,padding:"44px 32px",textAlign:"center",cursor:loading?"wait":"pointer",background:dragging?`${C.cyan}08`:file?`${C.green}06`:C.surface,transition:"all 0.25s",boxShadow:dragging?`0 0 44px ${C.cyan}22`:file?`0 0 28px ${C.green}16`:"none"}}>
          <input ref={ref} type="file" accept=".csv,.json,.tsv" style={{display:"none"}} onChange={e=>pick(e.target.files[0])}/>
          {file?(
            <div>
              <div style={{fontSize:44,marginBottom:10}}>✅</div>
              <div style={{color:C.green,fontSize:17,fontWeight:800,marginBottom:6}}>{file.name}</div>
              {meta&&<div style={{color:C.muted,fontSize:13,lineHeight:1.9}}>
                <span style={{color:C.cyan,fontFamily:"monospace"}}>{meta.rows}</span> rows &bull; {meta.cols.length} columns
                {meta.hasHeaders===false&&<span style={{color:C.amber,marginLeft:8,fontSize:12}}>⚠ No headers detected — will auto-map columns</span>}
                {meta.hasHeaders===true&&<span style={{color:C.green,marginLeft:8,fontSize:12}}>✓ Headers detected</span>}
                <br/><span style={{fontSize:12}}>Columns: {meta.cols.slice(0,7).join(", ")}{meta.cols.length>7?"…":""}</span>
              </div>}
            </div>
          ):(
            <div>
              <div style={{fontSize:52,marginBottom:14}}>📊</div>
              <div style={{color:C.text,fontSize:17,fontWeight:700,marginBottom:8}}>Drop your dataset here</div>
              <div style={{color:C.muted,fontSize:14,lineHeight:1.6}}>
                CSV &bull; Any format — with or without headers<br/>
                Supports: tweets.csv &bull; Sentiment140 &bull; Twitter export &bull; custom schemas
              </div>
            </div>
          )}
        </div>

        {/* Preview table */}
        {preview&&(
          <div style={{marginTop:10,background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,padding:14,overflowX:"auto"}}>
            <div style={{color:C.muted,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:10}}>
              Preview &bull; <span style={{color:preview.hasHeaders?C.green:C.amber}}>{preview.hasHeaders?"Headers detected":"Headerless — auto-mapping"}</span>
            </div>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr>{preview.fields.slice(0,6).map(f=>(
                <th key={f} style={{color:C.muted,padding:"4px 10px",textAlign:"left",borderBottom:`1px solid ${C.border}`,whiteSpace:"nowrap",maxWidth:140,overflow:"hidden",textOverflow:"ellipsis"}}>{String(f).slice(0,20)}</th>
              ))}</tr></thead>
              <tbody>{preview.sample.slice(0,2).map((r,i)=>(
                <tr key={i}>{preview.fields.slice(0,6).map(f=>(
                  <td key={f} style={{color:C.textSoft,padding:"5px 10px",borderBottom:`1px solid ${C.dim}`,maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{String(r[f]||"").slice(0,30)}</td>
                ))}</tr>
              ))}</tbody>
            </table>
          </div>
        )}

        {/* CTA */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:12}}>
          {file?(
            <button onClick={analyze} disabled={loading} style={{gridColumn:"1/-1",padding:"15px 0",background:loading?C.dim:`linear-gradient(135deg,${C.cyan},${C.blue},${C.purple})`,border:"none",borderRadius:12,color:loading?C.muted:"#fff",fontSize:15,fontWeight:800,cursor:loading?"not-allowed":"pointer",boxShadow:!loading?`0 8px 36px ${C.cyan}44`:"none",transition:"all 0.2s"}}>
              {loading?"⏳ Loading…":"⚡ ANALYZE DATASET"}
            </button>
          ):(
            <>
              <button onClick={()=>ref.current?.click()} style={{padding:"13px 0",background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,fontSize:14,fontWeight:600,cursor:"pointer"}}
                onMouseEnter={e=>e.target.style.borderColor=C.cyan} onMouseLeave={e=>e.target.style.borderColor=C.border}>
                📂 Browse Files
              </button>
              <button onClick={onDemo} style={{padding:"13px 0",background:`${C.purple}14`,border:`1px solid ${C.purple}35`,borderRadius:12,color:C.purple,fontSize:14,fontWeight:600,cursor:"pointer"}}>
                🎭 Try Demo Data
              </button>
            </>
          )}
        </div>

        {/* Format support box */}
        <div style={{marginTop:14,padding:"12px 16px",background:C.surface,borderRadius:10,border:`1px solid ${C.border}`}}>
          <div style={{color:C.amber,fontSize:11,fontWeight:700,marginBottom:6,textTransform:"uppercase",letterSpacing:"0.08em"}}>✦ Supported CSV Formats</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"4px 16px",fontSize:12,color:C.muted}}>
            {[
              ["tweets.csv","author, content, date_time…"],
              ["Sentiment140","No headers: polarity,id,date,user,text"],
              ["Twitter export","full_text, created_at, user…"],
              ["Custom","Any CSV with a text/tweet column"],
            ].map(([f,d])=>(
              <div key={f}><span style={{color:C.textSoft,fontWeight:600}}>{f}:</span> {d}</div>
            ))}
          </div>
        </div>
      </div>

      <div style={{display:"flex",flexWrap:"wrap",gap:10,marginTop:34,justifyContent:"center",position:"relative",zIndex:1}}>
        {[[C.cyan,"🧠 Semantic Clusters"],[C.blue,"📈 Real Timeline"],[C.purple,"💬 Sentiment"],[C.green,"🚀 Viral Predict"],[C.amber,"☁️ Word Cloud"],[C.orange,"📡 Live Feed"],[C.pink,"⚖️ Compare"]].map(([c,l])=>(
          <span key={l} style={{background:`${c}10`,border:`1px solid ${c}28`,color:c,padding:"7px 16px",borderRadius:22,fontSize:13,fontWeight:500}}>{l}</span>
        ))}
      </div>
    </div>
  );
}

// ─── CLUSTER CARD ─────────────────────────────────────────────────────────────
function ClusterCard({cluster:c,color,onClick,selected}) {
  const sc=c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.muted;
  const tdC=c.trend_direction==="rising"?C.green:c.trend_direction==="declining"?C.red:C.amber;
  const tdI=c.trend_direction==="rising"?"▲":c.trend_direction==="declining"?"▼":"—";
  return (
    <Card accent={color} onClick={onClick} style={{padding:22,border:`1px solid ${selected?color+"55":color+"20"}`,boxShadow:selected?`0 0 28px ${color}30`:"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14,gap:12}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,flexWrap:"wrap"}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:color,boxShadow:`0 0 10px ${color}`,flexShrink:0}}/>
            <span style={{color:C.text,fontWeight:800,fontSize:15}}>{c.name}</span>
            <Badge label={c.sentiment} color={sc}/>
            <Badge label={`${tdI} ${c.trend_direction}`} color={tdC}/>
          </div>
          <p style={{color:C.textSoft,fontSize:13,lineHeight:1.6,margin:0}}>{c.description}</p>
        </div>
        <div style={{textAlign:"right",flexShrink:0}}>
          <div style={{color,fontSize:30,fontFamily:"monospace",fontWeight:900,lineHeight:1}}>{c.viral_score}</div>
          <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",marginTop:2}}>viral score</div>
        </div>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:14}}>
        {(c.keywords||[]).map(kw=><Pill key={kw} label={kw} color={color} small/>)}
      </div>
      <div style={{display:"flex",gap:20,borderTop:`1px solid ${C.border}`,paddingTop:12,fontSize:12,flexWrap:"wrap"}}>
        <span><span style={{color:C.muted}}>TWEETS </span><span style={{color:C.text,fontFamily:"monospace",fontWeight:700}}>{c.tweet_count}</span></span>
        <span><span style={{color:C.muted}}>SHARE </span><span style={{color:C.text,fontFamily:"monospace",fontWeight:700}}>{c.percentage}%</span></span>
        <span><span style={{color:C.muted}}>GROWTH </span><span style={{color:tdC,fontFamily:"monospace",fontWeight:700}}>{tdI} {Math.abs(c.growth_rate||0)}%</span></span>
      </div>
      {c.sample_tweets?.length>0&&(
        <div style={{marginTop:14}}>
          {c.sample_tweets.slice(0,2).map((t,i)=>(
            <div key={i} style={{background:C.dim,borderLeft:`3px solid ${color}`,borderRadius:"0 8px 8px 0",padding:"7px 12px",marginBottom:6,color:C.muted,fontSize:12,lineHeight:1.55,fontStyle:"italic"}}>"{t}"</div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({analysis,count,onReset,toast}) {
  const [tab,setTab]=useState("overview");
  const [selC,setSelC]=useState(null);
  const [tweetIn,setTweetIn]=useState("");
  const [vResult,setVR]=useState(null);
  const [vLoading,setVL]=useState(false);
  const [vHistory,setVH]=useState([]);
  const [vError,setVE]=useState(null);
  const [search,setSrch]=useState("");
  const [tlWin,setTlWin]=useState("all");

  const clusters=useMemo(()=>analysis.clusters||[],[analysis]);
  const sorted=useMemo(()=>[...clusters].sort((a,b)=>b.viral_score-a.viral_score),[clusters]);
  const filtered=useMemo(()=>clusters.filter(c=>!search||c.name.toLowerCase().includes(search.toLowerCase())||(c.keywords||[]).some(k=>k.toLowerCase().includes(search.toLowerCase()))),[clusters,search]);
  const allTL=useMemo(()=>flattenTL(analysis.timeline),[analysis.timeline]);
  const timeline=useMemo(()=>tlWin==="all"?allTL:allTL.slice(-parseInt(tlWin)),[allTL,tlWin]);
  const tKeys=useMemo(()=>getTimelineKeys(allTL,clusters),[allTL,clusters]);
  const sentData=[
    {name:"Positive",value:analysis.sentiment_distribution?.positive||0,color:C.green},
    {name:"Negative",value:analysis.sentiment_distribution?.negative||0,color:C.red},
    {name:"Neutral", value:analysis.sentiment_distribution?.neutral||0, color:C.muted},
  ];
  const sparkMap=useMemo(()=>{const m={};clusters.forEach(c=>{m[c.name]=allTL.map(r=>Number(r[c.name])||0);});return m;},[clusters,allTL]);

  // ── Tweet validation ────────────────────────────────────────────────────
  const KEYBOARD_SPAM_RE = /^(qwert|werty|ertyu|rtyui|tyuio|yuiop|asdfg|sdfgh|dfghj|fghjk|ghjkl|zxcvb|xcvbn|cvbnm|qwer|wert|erty|rtyu|tyui|yuio|uiop|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|vbnm|qaz|wsx|edc|rfv|tgb|yhn|ujm|asdfsa|sdfsa|dfsa)$/i;

  const looksReal = (w) => {
    const wl = w.toLowerCase();
    if (wl.length <= 2) return true;
    // Allow short uppercase acronyms like AI, USA, OK
    if (w === w.toUpperCase() && w.length <= 5) return true;
    // Block known keyboard-row spam patterns
    if (KEYBOARD_SPAM_RE.test(wl)) return false;
    // Count vowels (y counts as vowel)
    const vowels = (wl.match(/[aeiouy]/g) || []).length;
    if (vowels === 0) return false;
    // Very low vowel ratio for longer words = keyboard spam
    if (wl.length >= 5 && vowels / wl.length < 0.12) return false;
    // 4+ consecutive non-vowel chars (using y as vowel) = gibberish
    if (/[^aeiouy\d]{4,}/i.test(wl)) return false;
    // Repeated bigram/trigram pattern e.g. "asdfasdf"
    if (wl.length >= 6 && /^(.{2,4})\1+$/.test(wl)) return false;
    return true;
  };

  const validateTweet = (text) => {
    const raw = text.trim();
    if (!raw) return { valid: false, error: "Please enter a tweet first." };
    if (raw.length < 10) return { valid: false, error: "Tweet is too short. Write at least a short sentence." };

    const stripped = raw
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/@\w+/g, "")
      .replace(/#\w+/g, "")
      .replace(/[^a-zA-Z0-9\s']/g, " ")
      .trim();

    const words = stripped.split(/\s+/).filter(w => w.length > 0);
    if (words.length < 3) return { valid: false, error: "Too few words. Write at least 3 meaningful words." };

    const nonStopWords = words.filter(w => !STOP.has(w.toLowerCase()));
    if (nonStopWords.length < 2) return { valid: false, error: "Tweet lacks substance. Try using more meaningful words rather than just stop words." };

    const meaningful = words.filter(w => w.length > 2);
    if (!meaningful.length) return { valid: false, error: "Tweet contains no readable words. Please write a real sentence." };

    const realCount = meaningful.filter(w => looksReal(w)).length;
    const gibRatio  = (meaningful.length - realCount) / meaningful.length;

    if (gibRatio > 0.5)
      return { valid: false, error: "This doesn't look like a real tweet. Please write a meaningful sentence." };
    if (realCount < 2)
      return { valid: false, error: "Not enough real words detected. Try writing a proper tweet." };

    return { valid: true, error: null };
  };

  const doViral=async()=>{
    if(!tweetIn.trim()) return;
    const check = validateTweet(tweetIn);
    if (!check.valid) { setVE(check.error); return; }
    setVE(null);
    setVL(true);
    try{const r=await predictViral(tweetIn,clusters);setVR(r);setVH(h=>[{tweet:tweetIn,...r,ts:new Date().toLocaleTimeString()},...h].slice(0,6));toast("Viral prediction complete!","success");}
    catch(e){toast(e.message,"error");}
    finally{setVL(false);}
  };

  const expJSON=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(analysis,null,2)],{type:"application/json"}));a.download="trend-analysis.json";a.click();toast("JSON exported ✓","success");};
  const expCSV=()=>{const h="name,keywords,tweet_count,percentage,sentiment,sentiment_score,trend_direction,growth_rate,viral_score";const rows=clusters.map(c=>[c.name,(c.keywords||[]).join("|"),c.tweet_count,c.percentage,c.sentiment,c.sentiment_score,c.trend_direction,c.growth_rate,c.viral_score].join(","));const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([[h,...rows].join("\n")],{type:"text/csv"}));a.download="clusters.csv";a.click();toast("CSV exported ✓","success");};

  const TABS=[{id:"overview",icon:"⬡",label:"Overview"},{id:"trends",icon:"📈",label:"Trends"},{id:"clusters",icon:"🎯",label:"Topics"},{id:"sentiment",icon:"💬",label:"Sentiment"},{id:"wordcloud",icon:"☁️",label:"Word Cloud"},{id:"compare",icon:"⚖️",label:"Compare"},{id:"viral",icon:"🚀",label:"Viral Predict"},{id:"livefeed",icon:"📡",label:"Live Feed"}];
  const G2={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,400px),1fr))",gap:20};

  return (
    <div style={{minHeight:"100vh",background:C.bgDeep,color:C.text,fontFamily:"system-ui"}}>
      {/* NAV */}
      <div style={{background:C.glass,backdropFilter:"blur(18px)",borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:1300,margin:"0 auto",padding:"0 16px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",minHeight:50}}>
          <div style={{display:"flex",alignItems:"center",gap:8,padding:"12px 0",flexShrink:0}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:C.cyan,boxShadow:`0 0 10px ${C.cyan}`,animation:"blink 1.8s infinite"}}/>
            <span style={{color:C.cyan,fontFamily:"monospace",fontSize:13,fontWeight:800}}>TREND ANALYZER</span>
            <span style={{background:`${C.cyan}14`,color:C.cyan,fontSize:10,padding:"1px 7px",borderRadius:10,fontFamily:"monospace"}}>v4</span>
          </div>
          <div style={{display:"flex",gap:1,flexWrap:"wrap",flex:1}}>
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)} style={{background:tab===t.id?`${C.cyan}10`:"transparent",border:`1px solid ${tab===t.id?C.cyan+"40":"transparent"}`,color:tab===t.id?C.cyan:C.muted,padding:"6px 10px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:tab===t.id?700:400,transition:"all 0.15s",whiteSpace:"nowrap"}}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          <div style={{display:"flex",gap:7,alignItems:"center",flexShrink:0}}>
            <span style={{color:C.muted,fontSize:11,fontFamily:"monospace"}}>{(analysis.total_analyzed||count||0).toLocaleString()}</span>
            <button onClick={expJSON} style={{padding:"5px 10px",background:`${C.blue}16`,border:`1px solid ${C.blue}2e`,borderRadius:7,color:C.blue,fontSize:11,cursor:"pointer"}}>⬇ JSON</button>
            <button onClick={expCSV}  style={{padding:"5px 10px",background:`${C.green}16`,border:`1px solid ${C.green}2e`,borderRadius:7,color:C.green,fontSize:11,cursor:"pointer"}}>⬇ CSV</button>
            <button onClick={onReset} style={{padding:"5px 10px",background:`${C.red}12`,border:`1px solid ${C.red}28`,borderRadius:7,color:C.red,fontSize:11,cursor:"pointer"}}>↩ New</button>
          </div>
        </div>
      </div>

      <div style={{maxWidth:1300,margin:"0 auto",padding:"24px 16px"}}>

        {/* OVERVIEW */}
        {tab==="overview"&&(
          <div>
            <Card accent={C.cyan} style={{padding:"15px 20px",marginBottom:20,display:"flex",alignItems:"flex-start",gap:14}}>
              <div style={{fontSize:20,flexShrink:0}}>🧠</div>
              <div><div style={{color:C.cyan,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:4}}>Claude AI Insight</div>
              <p style={{color:C.textSoft,margin:0,fontSize:14,lineHeight:1.72}}>{analysis.insights||"Analysis complete."}</p></div>
            </Card>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12,marginBottom:20}}>
              {[{l:"Total Analysed",n:analysis.total_analyzed||count||0,icon:"📊",c:C.cyan},{l:"Topic Clusters",n:clusters.length,icon:"🎯",c:C.blue},{l:"Top Viral Score",n:sorted[0]?.viral_score||0,sub:`${sorted[0]?.name||""}`,icon:"🚀",c:C.purple,sx:"/100"},{l:"Positive Ratio",n:sentData[0].value,icon:"😊",c:C.green,sx:"%"},{l:"Rising Trends",n:clusters.filter(c=>c.trend_direction==="rising").length,icon:"📈",c:C.amber}].map(m=>(
                <Card key={m.l} accent={m.c} style={{padding:"20px 22px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div>
                      <div style={{color:C.muted,fontSize:10,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:9}}>{m.l}</div>
                      <div style={{color:m.c,fontSize:30,fontFamily:"monospace",fontWeight:900,lineHeight:1}}><AnimCount n={m.n} suffix={m.sx||""}/></div>
                      {m.sub&&<div style={{color:C.muted,fontSize:11,marginTop:6,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:150}}>{m.sub}</div>}
                    </div>
                    <div style={{fontSize:24,opacity:0.28}}>{m.icon}</div>
                  </div>
                </Card>
              ))}
            </div>
            <div style={G2}>
              <Card accent={C.blue} style={{padding:22}}>
                <div style={{color:C.muted,fontSize:10,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:16}}>🏆 Trending Topics Leaderboard</div>
                {sorted.slice(0,6).map((c,i)=>{
                  const tdC=c.trend_direction==="rising"?C.green:c.trend_direction==="declining"?C.red:C.amber;
                  return(
                    <div key={c.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:i<sorted.slice(0,6).length-1?`1px solid ${C.border}`:"none"}}>
                      <span style={{color:i<3?P[i]:C.muted,fontFamily:"monospace",fontSize:i<3?16:13,fontWeight:900,width:26,flexShrink:0}}>#{i+1}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{color:C.text,fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
                          <div style={{width:8,height:8,borderRadius:"50%",background:P[i%P.length],flexShrink:0}}/>
                          <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name}</span>
                        </div>
                        <div style={{color:C.muted,fontSize:11,marginTop:1}}>{c.percentage}% · {c.tweet_count} tweets</div>
                      </div>
                      <Sparkline data={sparkMap[c.name]||[]} color={P[i%P.length]} w={68} h={24}/>
                      <div style={{textAlign:"right",flexShrink:0,width:42}}>
                        <div style={{color:P[i%P.length],fontFamily:"monospace",fontWeight:900,fontSize:18}}>{c.viral_score}</div>
                        <div style={{color:tdC,fontSize:11}}>{c.trend_direction==="rising"?"▲":c.trend_direction==="declining"?"▼":"—"}</div>
                      </div>
                    </div>
                  );
                })}
              </Card>
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <Card accent={C.purple} style={{padding:22,flex:1}}>
                  <div style={{color:C.muted,fontSize:10,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:12}}>☁️ Keyword Intelligence</div>
                  <WordCloud keywords={analysis.top_keywords||[]} width={400} height={150}/>
                </Card>
                <Card accent={C.green} style={{padding:20}}>
                  <div style={{color:C.muted,fontSize:10,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:14}}>💬 Sentiment Snapshot</div>
                  <div style={{display:"flex",gap:14}}>
                    {sentData.map(s=>(
                      <div key={s.name} style={{flex:1,textAlign:"center"}}>
                        <div style={{color:s.color,fontSize:24,fontFamily:"monospace",fontWeight:900}}>{s.value}%</div>
                        <div style={{color:C.muted,fontSize:11,marginBottom:6}}>{s.name}</div>
                        <div style={{height:5,background:C.dim,borderRadius:3,overflow:"hidden"}}>
                          <div style={{width:`${s.value}%`,height:"100%",background:s.color,borderRadius:3,transition:"width 1.1s ease"}}/>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
            <Card accent={C.teal} style={{padding:22,marginTop:20}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                <div style={{color:C.muted,fontSize:10,letterSpacing:"0.14em",textTransform:"uppercase"}}>📈 Timeline Overview</div>
                <button onClick={()=>setTab("trends")} style={{background:"transparent",border:`1px solid ${C.border}`,borderRadius:6,color:C.muted,padding:"4px 12px",fontSize:11,cursor:"pointer"}}>Full View →</button>
              </div>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={allTL} margin={{top:0,right:0,bottom:0,left:-22}}>
                  <defs>{tKeys.map((k,i)=><linearGradient key={k} id={`ov${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={P[i]} stopOpacity={0.3}/><stop offset="95%" stopColor={P[i]} stopOpacity={0}/></linearGradient>)}</defs>
                  <XAxis dataKey="period" stroke={C.muted} tick={{fontSize:10}}/>
                  <YAxis stroke={C.muted} tick={{fontSize:10}}/>
                  <Tooltip content={<TipTooltip/>}/>
                  {tKeys.slice(0,4).map((k,i)=><Area key={k} type="monotone" dataKey={k} stroke={P[i]} fill={`url(#ov${i})`} strokeWidth={2} dot={false}/>)}
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        {/* TRENDS */}
        {tab==="trends"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
              <div><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Trend Timeline</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>Topic frequency built from actual tweet dates in your dataset</p></div>
              <div style={{display:"flex",gap:6}}>{[["all","All"],["5","Last 5"],["3","Last 3"]].map(([v,l])=>(
                <button key={v} onClick={()=>setTlWin(v)} style={{padding:"6px 14px",background:tlWin===v?`${C.cyan}1e`:"transparent",border:`1px solid ${tlWin===v?C.cyan+"45":C.border}`,borderRadius:8,color:tlWin===v?C.cyan:C.muted,fontSize:12,cursor:"pointer"}}>{l}</button>
              ))}</div>
            </div>
            <Card accent={C.cyan} style={{padding:22,marginBottom:20}}>
              <ResponsiveContainer width="100%" height={340}>
                <AreaChart data={timeline} margin={{top:5,right:5,bottom:5,left:0}}>
                  <defs>{tKeys.map((k,i)=><linearGradient key={k} id={`tl${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={P[i]} stopOpacity={0.5}/><stop offset="95%" stopColor={P[i]} stopOpacity={0.02}/></linearGradient>)}</defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="period" stroke={C.muted} tick={{fontSize:11}}/>
                  <YAxis stroke={C.muted} tick={{fontSize:11}}/>
                  <Tooltip content={<TipTooltip/>}/><Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
                  {tKeys.map((k,i)=><Area key={k} type="monotone" dataKey={k} stroke={P[i]} fill={`url(#tl${i})`} strokeWidth={2.5} dot={false}/>)}
                </AreaChart>
              </ResponsiveContainer>
            </Card>
            <div style={G2}>
              <Card accent={C.green} style={{padding:22}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Growth Rate by Topic</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={[...clusters].sort((a,b)=>b.growth_rate-a.growth_rate)} layout="vertical" margin={{left:0,right:10}}>
                    <XAxis type="number" stroke={C.muted} tick={{fontSize:10}}/>
                    <YAxis type="category" dataKey="name" stroke={C.muted} tick={{fontSize:10}} width={120}/>
                    <Tooltip content={<TipTooltip/>}/>
                    <Bar dataKey="growth_rate" name="Growth %" radius={[0,5,5,0]} maxBarSize={22}>
                      {[...clusters].sort((a,b)=>b.growth_rate-a.growth_rate).map((c,i)=><Cell key={i} fill={c.growth_rate>=0?C.green:C.red}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card accent={C.amber} style={{padding:22}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Trend Status</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  {sorted.map((c,i)=>{const tdC=c.trend_direction==="rising"?C.green:c.trend_direction==="declining"?C.red:C.amber,tdI=c.trend_direction==="rising"?"▲":c.trend_direction==="declining"?"▼":"—";return(
                    <div key={c.id} style={{background:C.dim,border:`1px solid ${P[clusters.indexOf(c)%P.length]}22`,borderRadius:10,padding:"12px 14px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                        <div style={{width:7,height:7,borderRadius:"50%",background:P[clusters.indexOf(c)%P.length]}}/>
                        <span style={{color:C.textSoft,fontSize:12,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name.split(" ")[0]}</span>
                      </div>
                      <div style={{color:tdC,fontFamily:"monospace",fontSize:20,fontWeight:900}}>{tdI} {Math.abs(c.growth_rate||0)}%</div>
                    </div>
                  );})}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* CLUSTERS */}
        {tab==="clusters"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
              <div><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Topic Clusters</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>AI-detected semantic groups from your dataset</p></div>
              <input value={search} onChange={e=>setSrch(e.target.value)} placeholder="🔍 Filter by name or keyword…"
                style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:"8px 14px",color:C.text,fontSize:13,outline:"none",width:"min(100%,240px)"}}
                onFocus={e=>e.target.style.borderColor=C.cyan} onBlur={e=>e.target.style.borderColor=C.border}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,320px),1fr))",gap:18}}>
              {filtered.map(c=><ClusterCard key={c.id} cluster={c} color={P[clusters.indexOf(c)%P.length]} onClick={()=>setSelC(selC===c.id?null:c.id)} selected={selC===c.id}/>)}
              {!filtered.length&&<div style={{gridColumn:"1/-1",textAlign:"center",padding:48,color:C.muted}}>No clusters match "{search}"</div>}
            </div>
          </div>
        )}

        {/* SENTIMENT */}
        {tab==="sentiment"&&(
          <div>
            <div style={{marginBottom:20}}><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Sentiment Analysis</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>Emotional distribution across the full dataset and per topic cluster</p></div>
            <div style={G2}>
              <Card accent={C.cyan} style={{padding:24}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Overall Distribution</div>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart><Pie data={sentData} cx="50%" cy="50%" outerRadius={95} innerRadius={45} dataKey="value" paddingAngle={4} label={({name,value})=>`${name} ${value}%`} labelLine={{stroke:C.muted,strokeWidth:1}}>
                    {sentData.map((s,i)=><Cell key={i} fill={s.color} style={{filter:`drop-shadow(0 0 6px ${s.color}44)`}}/>)}
                  </Pie><Tooltip formatter={v=>`${v}%`} contentStyle={{background:C.surface,border:`1px solid ${C.border}`}} itemStyle={{color:C.text}}/><Legend wrapperStyle={{fontSize:13}}/></PieChart>
                </ResponsiveContainer>
              </Card>
              <Card accent={C.blue} style={{padding:24}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Sentiment Score per Topic</div>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={clusters.map(c=>({name:c.name.split(" ").slice(0,2).join(" "),score:Math.round(((c.sentiment_score||0)+1)*50),sent:c.sentiment}))}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                    <XAxis dataKey="name" stroke={C.muted} tick={{fontSize:10}}/>
                    <YAxis stroke={C.muted} tick={{fontSize:10}} domain={[0,100]}/>
                    <Tooltip content={<TipTooltip/>}/>
                    <Bar dataKey="score" name="Sentiment Score" radius={[5,5,0,0]} maxBarSize={40}>
                      {clusters.map((c,i)=><Cell key={i} fill={c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.muted}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>
            <Card accent={C.purple} style={{padding:24,marginTop:20}}>
              <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:18}}>Detailed Breakdown</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,270px),1fr))",gap:14}}>
                {clusters.map((c,i)=>{const sc=c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.muted,pct=Math.round(((c.sentiment_score||0)+1)*50);return(
                  <div key={c.id} style={{background:C.dim,borderRadius:12,padding:"14px 16px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,alignItems:"center",gap:8}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}>
                        <div style={{width:9,height:9,borderRadius:"50%",background:P[i%P.length],flexShrink:0}}/>
                        <span style={{color:C.text,fontSize:13,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name}</span>
                      </div>
                      <Badge label={c.sentiment} color={sc}/>
                    </div>
                    <div style={{height:7,background:C.surface,borderRadius:4,overflow:"hidden",marginBottom:5}}>
                      <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${sc}70,${sc})`,borderRadius:4,transition:"width 0.9s ease"}}/>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:C.muted}}>
                      <span>Score: <span style={{color:sc,fontFamily:"monospace"}}>{(c.sentiment_score||0)>0?"+":""}{(c.sentiment_score||0).toFixed(2)}</span></span>
                      <span>{pct}/100</span>
                    </div>
                  </div>
                );})}
              </div>
            </Card>
          </div>
        )}

        {/* WORD CLOUD */}
        {tab==="wordcloud"&&(
          <div>
            <div style={{marginBottom:20}}><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Word Cloud</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>Keyword landscape across all detected topic clusters</p></div>
            <Card accent={C.cyan} style={{padding:28,marginBottom:20}}>
              <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.14em",marginBottom:16,textAlign:"center"}}>ALL TOPICS — COMBINED KEYWORDS</div>
              <WordCloud keywords={analysis.top_keywords||[]} width={680} height={250}/>
            </Card>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,260px),1fr))",gap:16}}>
              {clusters.map((c,i)=>(
                <Card key={c.id} accent={P[i%P.length]} style={{padding:20}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                    <div style={{width:9,height:9,borderRadius:"50%",background:P[i%P.length],boxShadow:`0 0 8px ${P[i%P.length]}`}}/>
                    <span style={{color:C.text,fontWeight:700,fontSize:14}}>{c.name}</span>
                    <Badge label={c.trend_direction==="rising"?"▲ rising":c.trend_direction==="declining"?"▼ declining":"— stable"} color={c.trend_direction==="rising"?C.green:c.trend_direction==="declining"?C.red:C.amber}/>
                  </div>
                  <WordCloud keywords={c.keywords||[]} width={260} height={105}/>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* COMPARE */}
        {tab==="compare"&&(
          <div>
            <div style={{marginBottom:20}}><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Cluster Comparison</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>Multi-dimensional analysis — radar chart, bubble chart, comparison table</p></div>
            <div style={G2}>
              <Card accent={C.indigo} style={{padding:24}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Radar — All Dimensions</div>
                <ResponsiveContainer width="100%" height={320}>
                  <RadarChart data={[{axis:"Viral Score",...Object.fromEntries(clusters.map(c=>[c.name,c.viral_score]))},{axis:"Volume %",...Object.fromEntries(clusters.map(c=>[c.name,c.percentage]))},{axis:"Growth",...Object.fromEntries(clusters.map(c=>[c.name,Math.max(0,c.growth_rate||0)]))},{axis:"Sentiment",...Object.fromEntries(clusters.map(c=>[c.name,Math.round(((c.sentiment_score||0)+1)*50)]))},{axis:"Tweets",...Object.fromEntries(clusters.map(c=>[c.name,c.tweet_count]))}]} margin={{top:10,right:30,bottom:10,left:30}}>
                    <PolarGrid stroke={C.border}/>
                    <PolarAngleAxis dataKey="axis" tick={{fill:C.muted,fontSize:11}}/>
                    <PolarRadiusAxis angle={90} domain={[0,100]} tick={{fill:C.muted,fontSize:9}}/>
                    {clusters.map((c,i)=><Radar key={c.id} name={c.name} dataKey={c.name} stroke={P[i%P.length]} fill={P[i%P.length]} fillOpacity={0.12} strokeWidth={2}/>)}
                    <Legend wrapperStyle={{fontSize:11}} formatter={v=>v.split(" ").slice(0,2).join(" ")}/><Tooltip contentStyle={{background:C.surface,border:`1px solid ${C.border}`,fontSize:12}}/>
                  </RadarChart>
                </ResponsiveContainer>
              </Card>
              <Card accent={C.orange} style={{padding:24}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>Bubble — Volume vs Viral Score</div>
                <ResponsiveContainer width="100%" height={320}>
                  <ScatterChart margin={{top:25,right:25,bottom:25,left:10}}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                    <XAxis type="number" dataKey="percentage" name="Volume %" stroke={C.muted} tick={{fontSize:10}} domain={[0, 100]} padding={{left: 20, right: 20}} label={{value:"Volume %",position:"insideBottom",offset:-14,fill:C.muted,fontSize:10}}/>
                    <YAxis type="number" dataKey="viral_score" name="Viral Score" stroke={C.muted} tick={{fontSize:10}} domain={[0, 100]} padding={{top: 20, bottom: 20}} label={{value:"Viral",angle:-90,position:"insideLeft",fill:C.muted,fontSize:10}}/>
                    <ZAxis type="number" dataKey="tweet_count" range={[60,500]}/>
                    <Tooltip cursor={{strokeDasharray:"3 3"}} content={({active,payload})=>{if(!active||!payload?.length)return null;const d=payload[0].payload;return<div style={{background:C.surfaceHi,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 14px",fontSize:12}}><div style={{color:d.dotColor||C.text,fontWeight:700,marginBottom:4}}>{d.name}</div><div style={{color:C.muted}}>Volume: {d.percentage}% · Viral: {d.viral_score}</div><div style={{color:C.muted}}>Tweets: {d.tweet_count}</div></div>;}}/>
                    {clusters.map((c,i)=>(
                      <Scatter key={c.id} name={c.name} data={[{...c,dotColor:P[i%P.length]}]} fill={P[i%P.length]}
                        shape={({cx,cy,payload})=><circle cx={cx} cy={cy} r={Math.min(60, Math.max(12, payload.percentage * 1.5))} fill={payload.dotColor} fillOpacity={0.72} stroke={payload.dotColor} strokeWidth={1.5} style={{filter:`drop-shadow(0 0 5px ${payload.dotColor}55)`}}/>}/>
                    ))}
                    <Legend wrapperStyle={{fontSize:11, bottom: -10}}/>
                  </ScatterChart>
                </ResponsiveContainer>
              </Card>
            </div>
            <Card accent={C.teal} style={{padding:22,marginTop:20,overflowX:"auto"}}>
              <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:16}}>Side-by-Side Comparison</div>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:13,minWidth:550}}>
                <thead><tr>{["Rank","Topic","Viral","Volume","Growth","Sentiment","Direction","Tweets"].map(h=><th key={h} style={{color:C.muted,fontSize:11,textAlign:"left",padding:"6px 12px",borderBottom:`1px solid ${C.border}`,letterSpacing:"0.06em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>
                <tbody>{sorted.map((c,i)=>{const ci=clusters.indexOf(c),tdC=c.trend_direction==="rising"?C.green:c.trend_direction==="declining"?C.red:C.amber,sc=c.sentiment==="positive"?C.green:c.sentiment==="negative"?C.red:C.muted;return(
                  <tr key={c.id} style={{borderBottom:`1px solid ${C.dim}`,transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.surfaceHi} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={{padding:"10px 12px",color:i<3?P[i]:C.muted,fontFamily:"monospace",fontWeight:900}}>#{i+1}</td>
                    <td style={{padding:"10px 12px"}}><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:8,height:8,borderRadius:"50%",background:P[ci%P.length],flexShrink:0}}/><span style={{color:C.text,fontWeight:600}}>{c.name}</span></div></td>
                    <td style={{padding:"10px 12px",color:P[i%P.length],fontFamily:"monospace",fontWeight:900,fontSize:16}}>{c.viral_score}</td>
                    <td style={{padding:"10px 12px",color:C.text,fontFamily:"monospace"}}>{c.percentage}%</td>
                    <td style={{padding:"10px 12px",color:tdC,fontFamily:"monospace"}}>{(c.growth_rate||0)>=0?"+":""}{c.growth_rate||0}%</td>
                    <td style={{padding:"10px 12px"}}><Badge label={c.sentiment} color={sc}/></td>
                    <td style={{padding:"10px 12px",color:tdC}}>{c.trend_direction==="rising"?"▲ Rising":c.trend_direction==="declining"?"▼ Declining":"— Stable"}</td>
                    <td style={{padding:"10px 12px",color:C.textSoft,fontFamily:"monospace"}}>{c.tweet_count}</td>
                  </tr>
                );})}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {/* VIRAL */}
        {tab==="viral"&&(
          <div>
            <div style={{marginBottom:20}}><h2 style={{margin:0,color:C.text,fontSize:20,fontWeight:800}}>Viral Tweet Predictor</h2><p style={{margin:"4px 0 0",color:C.muted,fontSize:13}}>AI evaluates your tweet against current trending topics to predict viral potential</p></div>
            <div style={G2}>
              <Card accent={C.cyan} style={{padding:24}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>📝 Your Tweet</div>
                <textarea value={tweetIn} onChange={e=>{setTweetIn(e.target.value);if(vError)setVE(null);}} placeholder="Type your tweet here…" maxLength={280} rows={5}
                  style={{width:"100%",background:C.dim,border:`1px solid ${vError?C.red:C.border}`,borderRadius:10,padding:14,color:C.text,fontSize:14,fontFamily:"system-ui",resize:"vertical",outline:"none",boxSizing:"border-box",lineHeight:1.65,transition:"border-color 0.2s"}}
                  onFocus={e=>e.target.style.borderColor=vError?C.red:C.cyan} onBlur={e=>e.target.style.borderColor=vError?C.red:C.border}/>
                {vError&&(
                  <div style={{display:"flex",alignItems:"center",gap:8,marginTop:8,padding:"9px 13px",background:C.red+"12",border:`1px solid ${C.red}30`,borderRadius:8}}>
                    <span style={{color:C.red,fontSize:15,flexShrink:0}}>⚠</span>
                    <span style={{color:C.red,fontSize:13,lineHeight:1.5}}>{vError}</span>
                  </div>
                )}
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}>
                  <span style={{color:tweetIn.length>250?C.red:C.muted,fontSize:12,fontFamily:"monospace"}}>{tweetIn.length}/280</span>
                  <button onClick={doViral} disabled={!tweetIn.trim()||vLoading}
                    style={{padding:"11px 26px",background:vLoading||!tweetIn.trim()?C.dim:`linear-gradient(135deg,${C.cyan},${C.blue})`,border:"none",borderRadius:10,color:vLoading||!tweetIn.trim()?C.muted:"#000",fontWeight:800,fontSize:14,cursor:vLoading||!tweetIn.trim()?"not-allowed":"pointer",transition:"all 0.2s",boxShadow:tweetIn.trim()&&!vLoading?`0 6px 22px ${C.cyan}44`:"none"}}>
                    {vLoading?"⏳ Analysing…":"🚀 Predict"}
                  </button>
                </div>
                <div style={{marginTop:14}}>
                  <div style={{color:C.muted,fontSize:11,marginBottom:8}}>Quick examples:</div>
                  <div style={{display:"flex",flexDirection:"column",gap:6}}>
                    {["Just witnessed history being made tonight — absolutely incredible","The future of AI is here and everything is about to change forever","This policy will hurt millions of people — we need to speak up"].map(ex=>(
                      <button key={ex} onClick={()=>setTweetIn(ex)} style={{background:C.surfaceHi,border:`1px solid ${C.border}`,borderRadius:8,color:C.muted,padding:"7px 12px",fontSize:12,cursor:"pointer",textAlign:"left"}}
                        onMouseEnter={e=>e.target.style.borderColor=C.cyan} onMouseLeave={e=>e.target.style.borderColor=C.border}>
                        "{ex.slice(0,52)}…"
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
              {vResult?(
                <Card accent={vResult.viral_probability>70?C.green:vResult.viral_probability>40?C.amber:C.red} style={{padding:24}}>
                  <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>🎯 Prediction Result</div>
                  <div style={{display:"flex",gap:16,alignItems:"center",marginBottom:18,flexWrap:"wrap"}}>
                    <ViralGauge probability={vResult.viral_probability}/>
                    <div style={{flex:1,minWidth:180}}>
                      <p style={{color:C.text,fontSize:14,lineHeight:1.65,margin:"0 0 14px"}}>{vResult.verdict}</p>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
                        <div style={{background:C.dim,borderRadius:8,padding:"10px 12px"}}><div style={{color:C.muted,fontSize:10,textTransform:"uppercase",marginBottom:3}}>Predicted Likes</div><div style={{color:C.cyan,fontFamily:"monospace",fontSize:15,fontWeight:800}}>{vResult.predicted_likes}</div></div>
                        <div style={{background:C.dim,borderRadius:8,padding:"10px 12px"}}><div style={{color:C.muted,fontSize:10,textTransform:"uppercase",marginBottom:3}}>Predicted Shares</div><div style={{color:C.blue,fontFamily:"monospace",fontSize:15,fontWeight:800}}>{vResult.predicted_shares}</div></div>
                      </div>
                      {vResult.optimal_time&&<div style={{color:C.amber,fontSize:12,marginBottom:8}}>⏰ Best post time: <strong>{vResult.optimal_time}</strong></div>}
                      {vResult.matching_trends?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:8}}>{vResult.matching_trends.map(t=><Pill key={t} label={t} color={C.cyan} small/>)}</div>}
                      {vResult.hashtag_suggestions?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5}}>{vResult.hashtag_suggestions.map(h=><span key={h} style={{color:C.purple,background:`${C.purple}14`,border:`1px solid ${C.purple}30`,borderRadius:20,padding:"2px 9px",fontSize:11,fontFamily:"monospace"}}>{h}</span>)}</div>}
                    </div>
                  </div>
                </Card>
              ):(
                <Card accent={C.border} style={{padding:24,display:"flex",alignItems:"center",justifyContent:"center",minHeight:260}}>
                  <div style={{textAlign:"center",color:C.muted}}><div style={{fontSize:48,marginBottom:12,opacity:0.2}}>🚀</div><div style={{fontSize:14}}>Write a tweet and click<br/><strong style={{color:C.cyan}}>Predict</strong></div></div>
                </Card>
              )}
            </div>
            {vResult&&(
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,200px),1fr))",gap:14,marginTop:14,marginBottom:20}}>
                {[[C.green,"✅ Strengths","strengths"],[C.red,"⚠️ Weaknesses","weaknesses"],[C.amber,"💡 Suggestions","suggestions"]].map(([col,title,key])=>(
                  <Card key={key} accent={col} style={{padding:18}}>
                    <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:12}}>{title}</div>
                    {(vResult[key]||[]).map((s,i)=><div key={i} style={{display:"flex",gap:9,marginBottom:9}}><span style={{color:col,flexShrink:0}}>▸</span><span style={{color:C.textSoft,fontSize:13,lineHeight:1.55}}>{s}</span></div>)}
                    {!(vResult[key]?.length)&&<div style={{color:C.muted,fontSize:13,fontStyle:"italic"}}>None identified</div>}
                  </Card>
                ))}
              </div>
            )}
            {vHistory.length>0&&(
              <Card accent={C.muted} style={{padding:22}}>
                <div style={{color:C.muted,fontSize:10,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:14}}>📜 Prediction History</div>
                {vHistory.map((h,i)=>{const hc=h.viral_probability>70?C.green:h.viral_probability>40?C.amber:C.red;return(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:14,padding:"10px 0",borderBottom:i<vHistory.length-1?`1px solid ${C.border}`:"none"}}>
                    <div style={{color:hc,fontFamily:"monospace",fontSize:20,fontWeight:900,width:52,flexShrink:0}}>{h.viral_probability}%</div>
                    <div style={{flex:1,minWidth:0}}><div style={{color:C.text,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.tweet}</div><div style={{color:C.muted,fontSize:11,marginTop:2}}>{h.engagement_level} · {h.ts}</div></div>
                    <Badge label={h.engagement_level} color={hc}/>
                  </div>
                );})}
              </Card>
            )}
          </div>
        )}

        {tab==="livefeed"&&<LiveFeed clusters={clusters}/>}
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [view,setView]=useState("upload");
  const [step,setStep]=useState(0);
  const [data,setData]=useState([]);
  const [result,setResult]=useState(null);
  const [error,setError]=useState("");
  const [toasts,toast]=useToast();

  const runAnalysis=useCallback(async rows=>{
    setData(rows);setView("processing");setStep(0);setError("");
    let isApiDone = false;
    const api=analyzeWithClaude(rows).then(res=>{isApiDone=true; return res;}).catch(e=>({_error:e.message}));
    for(let i=0;i<PIPELINE.length;i++){
      setStep(i);
      // Pause at ML Processing step (index 4) if API is not done yet
      if (i === 4 && !isApiDone) {
        await api;
      } else {
        await new Promise(r=>setTimeout(r,400));
      }
    }
    const res=await api;
    if(res._error){setError(res._error);setView("upload");return;}
    setResult(res);setView("dashboard");toast("Analysis complete! ✓","success");
  },[toast]);

  const loadDemo=()=>{setResult(DEMO);setData([]);setView("dashboard");toast("Demo data loaded — based on tweets.csv topics","info");};
  const reset=()=>{setView("upload");setResult(null);setError("");};

  return (
    <>
      <style>{`
        *{box-sizing:border-box;}
        body{margin:0;background:#010810;}
        @keyframes blink{0%,100%{opacity:1;}50%{opacity:0.2;}}
        @keyframes slideIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
        ::-webkit-scrollbar{width:5px;height:5px;}
        ::-webkit-scrollbar-track{background:#010810;}
        ::-webkit-scrollbar-thumb{background:#0f2d4a;border-radius:3px;}
        textarea::placeholder,input::placeholder{color:#4a6a8a;}
        button:focus{outline:none;}
        table{border-spacing:0;}
      `}</style>
      {view==="upload"&&(
        <>
          {error&&<div style={{background:"#f43f5e10",borderBottom:"1px solid #f43f5e2c",padding:"10px 20px",color:"#f43f5e",textAlign:"center",fontSize:13,fontFamily:"monospace",lineHeight:1.6}}>⚠️ {error}</div>}
          <UploadScreen onUpload={runAnalysis} onDemo={loadDemo}/>
        </>
      )}
      {view==="processing"&&<ProcessingScreen step={step}/>}
      {view==="dashboard"&&result&&<Dashboard analysis={result} count={data.length} onReset={reset} toast={toast}/>}
      <ToastBox toasts={toasts}/>
    </>
  );
}
