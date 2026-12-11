// Wire validation matches Code.gs; local fixtures exercise both copies.
(function () {
"use strict";
const TRACE_HEADER = 'session_t,round_t,round,phase,kind,player,role,x,y,z,yaw,room,crouched,boosting,custody,score,event,detail';
const FLOOR_HEADER = TRACE_HEADER+',map,floor,floor_state,warp';
const META_FIELDS = 'schema_version,session_id,started_utc,ended_utc,map_id,mode,build_sha,build_version,player_count,test_tag,floor_id,winner_ids,capture_counts'.split(',');
const V2_NAME = /^trace-\d{8}-\d{6}-([0-9a-f]{32})-r(0|[1-9]\d{0,19})\.csv$/;
const LEGACY_NAME = /^trace-\d{8}-\d{6}(-[A-Za-z0-9]{1,16})?\.csv$/;
const UINT64 = '18446744073709551615';
function hasControl(value) { return /[\x00-\x1f\x7f-\x9f]/.test(value); }
function decimal(value) { return typeof value==='string' && !hasControl(value) && value===value.trim() && /^(0|[1-9]\d{0,19})$/.test(value) && (value.length < 20 || value <= UINT64); }
function utc(value) {
  if (hasControl(value) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,19) === value.slice(0,19);
}
function unknownMetadata() { return {schema_version:'1',session_id:'',round:'',started_utc:'',ended_utc:'',map_id:'unknown',mode:'unknown',build_sha:'unknown',build_version:'',player_count:'',test_tag:'',floor_id:'',winner_ids:'',capture_counts:''}; }
// Strict quoted CSV, including escaped quotes and embedded line breaks. A finalized upload must contain complete rows.
function traceCsv(body) {
  const rows = []; let row = [], field = '', quoted = false, closed = false;
  body = body.replace(/^\uFEFF/, '');
  for (let i=0;i<body.length;i++) {
    const c=body[i];
    if (quoted) { if(c === '"') { if(body[i+1] === '"') {field+='"';i++;} else {quoted=false;closed=true;} } else field+=c; }
    else if(c === '"') { if(field || closed) throw Error('bad-csv'); quoted=true; }
    else if(c === ',' || c === '\n' || c === '\r') {
      row.push(field);field='';closed=false;
      if(c !== ',') { if(c === '\r' && body[i+1] === '\n') i++; if(row.length>1 || row[0]) rows.push(row);row=[]; }
    } else { if(closed) throw Error('bad-csv');field+=c; }
  }
  if(quoted) throw Error('incomplete-csv');
  if(field || row.length || closed) {row.push(field);rows.push(row);}
  return rows;
}
function traceMetadata(body, name) {
  const rows=traceCsv(body), header=rows.shift();
  if(!header || !rows.length) throw Error('not-a-trace');
  const wireHeader=header.join(','), metadataSuffix=','+META_FIELDS.join(',');
  const version=[TRACE_HEADER,FLOOR_HEADER].includes(wireHeader) ? 1 : [TRACE_HEADER+metadataSuffix,FLOOR_HEADER+metadataSuffix].includes(wireHeader) ? 2 : 0;
  const idx=Object.fromEntries(header.map((key,i)=>[key,i]));
  if(!version) throw Error('bad-header');
  const match=V2_NAME.exec(name);
  if(hasControl(name) || version===2 && !match || version===1 && !LEGACY_NAME.test(name)) throw Error('bad-name');
  let result=unknownMetadata(); const maps=new Set(), modes=new Set();
  for(const cells of rows) {
    if(cells.length!==header.length || !decimal(cells[2]) || !/^(?:\d+(?:\.\d+)?)$/.test(cells[0]) || !Number.isFinite(Number(cells[0]))) throw Error('bad-row');
    if([0,1,5,7,8,9,10,11,12,13,14,15].some(i=>hasControl(cells[i]))) throw Error('bad-row');
    for(const i of [1,7,8,9,10,11,15]) if(cells[i] && (!/^-?\d+(?:\.\d+)?$/.test(cells[i]) || !Number.isFinite(Number(cells[i])))) throw Error('bad-number');
    if(cells[5] && !decimal(cells[5]) || [12,13,14].some(i=>cells[i] && !/^[01]$/.test(cells[i]))) throw Error('bad-row');
    if(idx.map!==undefined && (hasControl(cells[idx.map]) || !/^[A-Za-z0-9_-]{0,64}$/.test(cells[idx.map]) || !['','B1','1F','2F','B1-1F','1F-2F','unknown'].includes(cells[idx.floor]) || !['','floor','stairs','unknown'].includes(cells[idx.floor_state]) || !['','0','1'].includes(cells[idx.warp]))) throw Error('bad-floor');
    if(version===1) continue;
    const m=Object.fromEntries(META_FIELDS.map(key=>[key,cells[idx[key]]])); m.round=cells[2];
    if(META_FIELDS.some(key=>hasControl(m[key]))) throw Error('bad-metadata');
    if(m.schema_version!=='2' || !/^[0-9a-f]{32}$/.test(m.session_id) || m.session_id!==match[1] || m.round!==match[2]) throw Error('bad-identity');
    if(!utc(m.started_utc) || m.ended_utc && (!utc(m.ended_utc) || Date.parse(m.ended_utc)<Date.parse(m.started_utc)) || !['main','m2','mart','qa','unknown'].includes(m.map_id) || !['normal','tag','unknown'].includes(m.mode)) throw Error('bad-metadata');
    if(!/^(?:[0-9a-f]{7,12}|unknown)$/.test(m.build_sha) || m.build_version.length>64 || /[\x00-\x1f\x7f]/.test(m.build_version) || !/^[0-4]$/.test(m.player_count) || !/^[A-Za-z0-9 _.\-가-힣]{0,40}$/.test(m.test_tag) || !['','unknown','0','1','2'].includes(m.floor_id)) throw Error('bad-metadata');
    const winners=m.winner_ids?m.winner_ids.split('|'):[], captures=m.capture_counts?m.capture_counts.split('|'):[];
    if(winners.length>4 || new Set(winners).size!==winners.length || winners.some(id=>!decimal(id)) || captures.length>4 || captures.some(v=>v.split(':').length!==2 || !v.split(':').every(decimal)) || new Set(captures.map(v=>v.split(':')[0])).size!==captures.length) throw Error('bad-results');
    if(winners.length && (m.mode!=='tag' || !m.ended_utc || cells[3]!=='Result' || cells[16]!=='round-finished')) throw Error('unfinished-result');
    if(result.schema_version==='2' && (result.started_utc!==m.started_utc || result.session_id!==m.session_id || result.round!==m.round)) throw Error('mixed-identity');
    maps.add(m.map_id);modes.add(m.mode);result=m;
  }
  if(maps.size>1) result.map_id='unknown';
  if(modes.size>1) result.mode='unknown';
  return result;
}
function metadata(text) {
  if(new TextEncoder().encode(text).length>20*1024*1024) throw Error('bad-size');
  const rows=traceCsv(text), head=rows[0]||[], last=rows[rows.length-1]||[];
  const session=last[head.indexOf('session_id')], round=last[2];
  return traceMetadata(text, session ? `trace-20000101-000000-${session}-r${round}.csv` : 'trace-20000101-000000.csv');
}
// Local session-local files contain consecutive round segments; uploads remain strictly one UUID/round.
function segments(text) {
  if(new TextEncoder().encode(text).length>20*1024*1024) throw Error('bad-size');
  const table=traceCsv(text), header=table.shift();
  if(!header || header.indexOf('schema_version')<0) return [{text,metadata:metadata(text)}];
  const parts=[];let identity=null; const idx=Object.fromEntries(header.map((key,i)=>[key,i]));
  for(const cells of table) {
    if(identity!==null && identity!==cells[idx.session_id]) throw Error('mixed-session');
    identity=cells[idx.session_id];
    const key=JSON.stringify([cells[idx.session_id],cells[idx.round],cells[idx.started_utc]]);
    if(!parts.length || parts[parts.length-1].key!==key) parts.push({key,rows:[]});
    parts[parts.length-1].rows.push(cells);
  }
  if(!parts.length) throw Error('not-a-trace');
  const escape=value=>/[",\r\n]/.test(value)?'"'+value.replace(/"/g,'""')+'"':value;
  return parts.map(part=>{const value=[header,...part.rows].map(row=>row.map(escape).join(',')).join('\n')+'\n';return {text:value,metadata:metadata(value)};});
}
function roundTraces(traces) {
  const rounds=new Map(), overlaps=new Map();
  // Compare wire values only: playback adds derived floor/warp annotations to these objects.
  const fields='t,rt,round,phase,kind,player,role,x,y,z,yaw,room,crouched,boosting,custody,score,event,detail,mapLog,floorLog,stateLog,warpLog'.split(',');
  for(const trace of traces) {
    const meta=trace.metadata||{};
    const key=meta.session_id ? meta.session_id+':'+meta.round : trace.name;
    const finalized=Boolean(meta.ended_utc && (trace.rows||[]).some(row=>row.event==='round-finished'));
    if(!rounds.has(key)) rounds.set(key,{...trace,rows:[],finalized:false});
    const round=rounds.get(key);
    if(!meta.session_id) round.rows=round.rows.concat(trace.rows||[]);
    else {
      if(!overlaps.has(key)) overlaps.set(key,{sources:new Map(),maximum:new Map()});
      const {sources,maximum}=overlaps.get(key), source=trace.sourceName||trace.name;
      if(!sources.has(source)) sources.set(source,new Map());
      const counts=sources.get(source);
      for(const row of trace.rows||[]) {
        const rowKey=JSON.stringify(fields.map(field=>row[field]));
        const count=(counts.get(rowKey)||0)+1;counts.set(rowKey,count);
        if(count>(maximum.get(rowKey)||0)) {round.rows.push(row);maximum.set(rowKey,count);}
      }
    }
    // Post-result local samples must never erase the immutable completed round result.
    if(finalized || !round.finalized) {round.metadata=meta;round.finalized=finalized;}
  }
  return [...rounds.values()].map(round=>{round.rows.sort((a,b)=>a.t-b.t);return round;});
}
function groups(traces) {
  const grouped=new Map();
  for(const trace of traces) {
    const key=trace.metadata && trace.metadata.session_id || trace.name;
    if(!grouped.has(key)) grouped.set(key,{name:key,rows:[],traces:[],metadata:trace.metadata,sample:trace.sample});
    const group=grouped.get(key);group.traces.push(trace);group.rows=group.rows.concat(trace.rows||[]);
  }
  return [...grouped.values()];
}
function matches(meta, filters) {return Object.entries(filters).every(([k,v])=>!v || (k==='test_tag'||k==='build_sha' ? String(meta[k]||'').toLowerCase().includes(v.toLowerCase()) : String(meta[k]||'unknown')===v));}
function summary(meta,rows) {
  const finished=rows.some(r=>r.event==='round-finished');
  let result='Unfinished';
  if(finished) {
    if(meta.mode==='tag') result=meta.ended_utc && meta.winner_ids ? 'Winners: '+meta.winner_ids.split('|').map(id=>'P'+id).join(', ') : 'Unknown result';
    else if(meta.mode==='normal') result=rows.filter(r=>r.event==='round-finished').map(r=>/winner=(\w+)/.exec(r.detail||'')?.[1]).filter(Boolean).join(', ') || 'Unknown result';
    else result='Unknown result';
  }
  const captures=Object.fromEntries((meta.capture_counts||'').split('|').filter(Boolean).map(p=>p.split(':')));
  return {result,captures,exchanges:rows.filter(r=>r.event==='tag-exchange').length};
}
function label(meta) {
  const start=meta.started_utc ? new Date(meta.started_utc).toLocaleString('en-GB',{timeZone:'Asia/Seoul',hour12:false})+' KST' : 'Time unknown';
  return `${start} | ${meta.map_id||'unknown'} / ${meta.mode||'unknown'} | players ${meta.player_count||'?'} | ${meta.test_tag||'-'} | ${meta.build_sha||'unknown'} ${meta.build_version||''}`;
}
window.TraceModel={metadata,segments,roundTraces,groups,matches,summary,label,parseCsv:traceCsv};
})();
