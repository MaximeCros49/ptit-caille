// This publishable key is intended for public browser clients.
// Database RLS and column grants control what anonymous players may do.
const API_URL = "https://jjpqqfwayksrebmfbcnn.supabase.co/rest/v1/caille_scores";
const API_KEY = "sb_publishable_hjfE7Si-DARwqSTZUT-qdQ_jA8rFqi9";
const SELECT_FIELDS = "id,name,counts,std,created_at";
const CAPACITY = 160;
const LIMIT = 200;

export function makeScoreId() {
  return crypto.randomUUID();
}
function fromRow(row) {
  if (!row || typeof row.id !== "string" || typeof row.name !== "string" ||
      !Number.isFinite(Number(row.std)) || !Array.isArray(row.counts) ||
      row.counts.length !== 432 || row.counts.some(n => !Number.isInteger(n) || n < 0 || n > CAPACITY)) {
    throw new Error("Score incorrect");
  }
  return {id:row.id,name:row.name,std:Number(row.std),time:Date.parse(row.created_at),
    trays:Array.from({length:4},(_,i)=>({counts:row.counts.slice(i*108,(i+1)*108),capacity:CAPACITY}))};
}
async function request(params,options={}) {
  const url = new URL(API_URL);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),10000);
  try {
    const response = await fetch(url,{...options,signal:controller.signal,
      headers:{apikey:API_KEY,Accept:"application/json",...(options.headers||{})}});
    if(!response.ok){const error=new Error("Erreur serveur : "+response.status);error.status=response.status;throw error;}
    return await response.json();
  } finally {clearTimeout(timeout);}
}
export async function fetchScores() {
  const rows=await request({select:SELECT_FIELDS,order:"std.asc,created_at.asc,id.asc",limit:String(LIMIT)});
  return rows.map(fromRow);
}
export async function submitScore(score,name) {
  const counts=score.trays.flatMap(t=>t.counts);
  const body={id:score.id,name,counts};
  try {
    const result=await request({select:SELECT_FIELDS},{method:"POST",
      headers:{"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify(body)});
    return fromRow(result[0]);
  } catch(error) {
    // A response can be lost after the insertion. Check the same UUID before
    // requesting another insert so retries cannot duplicate a score.
    try{
      const data=await request({select:SELECT_FIELDS,id:"eq."+score.id,limit:"1"});
      const row=data[0];
      if(row&&row.counts?.length===counts.length&&row.counts.every((n,i)=>n===counts[i]))return fromRow(row);
    }catch{}
    throw error;
  }
}
