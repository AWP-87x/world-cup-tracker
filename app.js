import { fixtures } from './data.js';

const LS_DATA='wc2026-v2-data';
const LS_SETTINGS='wc2026-v2-settings';
let state = loadData();
let settings = loadSettings();
let timer = null;

function loadData(){
  const saved = localStorage.getItem(LS_DATA);
  if(saved) return JSON.parse(saved);
  return { matches: fixtures.map(f => ({...f, homeScore:'', awayScore:'', status:'Scheduled', stats:{}, odds:{home:'',draw:'',away:'',bookmaker:''}, apiId:''})) };
}
function saveData(){ localStorage.setItem(LS_DATA, JSON.stringify(state)); }
function loadSettings(){
  return JSON.parse(localStorage.getItem(LS_SETTINGS) || '{"provider":"none","apiKey":"","proxyUrl":"","refreshInterval":"0"}');
}
function saveSettings(){ localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); }
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const byNo = n => state.matches.find(m => Number(m.n) === Number(n));
const clean = v => (v ?? '').toString().trim();

function init(){
  wireTabs(); wireControls(); renderAll(); applySettingsToForm(); setupAutoRefresh();
}
function wireTabs(){
  $$('.tab').forEach(btn => btn.addEventListener('click', () => {
    $$('.tab').forEach(b=>b.classList.remove('active')); btn.classList.add('active');
    $$('.view').forEach(v=>v.classList.remove('active')); $('#'+btn.dataset.view).classList.add('active');
  }));
}
function wireControls(){
  ['search','teamFilter','stageFilter','tvFilter'].forEach(id => $('#'+id).addEventListener('input', renderTables));
  $('#exportBtn').onclick = exportJson; $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = importJson; $('#resetBtn').onclick = resetData; $('#syncBtn').onclick = syncLiveStats;
  $('#saveSettings').onclick = () => {settings={provider:$('#provider').value,apiKey:$('#apiKey').value,proxyUrl:$('#proxyUrl').value,refreshInterval:$('#refreshInterval').value}; saveSettings(); setupAutoRefresh(); updateStatus('Settings saved', true);};
}
function applySettingsToForm(){
  $('#provider').value=settings.provider||'none'; $('#apiKey').value=settings.apiKey||''; $('#proxyUrl').value=settings.proxyUrl||''; $('#refreshInterval').value=settings.refreshInterval||'0';
  updateStatus(settings.provider && settings.provider !== 'none' ? 'Live provider configured' : 'Live stats not connected', settings.provider !== 'none');
}
function setupAutoRefresh(){
  if(timer) clearInterval(timer);
  const sec=Number(settings.refreshInterval||0);
  if(sec>0 && settings.provider !== 'none') timer=setInterval(syncLiveStats, sec*1000);
}
function filters(){ return {q:$('#search').value.toLowerCase(),team:$('#teamFilter').value,stage:$('#stageFilter').value,tv:$('#tvFilter').value}; }
function filteredMatches(){
  const f=filters();
  return state.matches.filter(m => {
    const hay=[m.n,m.date,m.time,m.stage,m.group,m.home,m.away,m.venue,m.tv].join(' ').toLowerCase();
    return (!f.q || hay.includes(f.q)) && (!f.team || m.home===f.team || m.away===f.team) && (!f.stage || m.stage===f.stage) && (!f.tv || m.tv===f.tv);
  }).sort((a,b)=> (a.date+a.time).localeCompare(b.date+b.time) || a.n-b.n);
}
function renderAll(){ populateTeamFilter(); renderDashboard(); renderTables(); renderStandings(); renderBracket(); renderLive(); }
function renderTables(){ renderFixtures(); renderOdds(); renderTv(); renderDashboard(); renderLive(); }
function populateTeamFilter(){
  const teams=[...new Set(state.matches.filter(m=>m.stage==='Group').flatMap(m=>[m.home,m.away]))].sort();
  $('#teamFilter').innerHTML='<option value="">All teams</option>'+teams.map(t=>`<option>${t}</option>`).join('');
}
function resultComplete(m){ return clean(m.homeScore) !== '' && clean(m.awayScore) !== ''; }
function renderDashboard(){
  const done=state.matches.filter(resultComplete); const goals=done.reduce((s,m)=>s+Number(m.homeScore||0)+Number(m.awayScore||0),0);
  $('#matchCount').textContent=state.matches.length; $('#doneCount').textContent=done.length; $('#goalCount').textContent=goals;
  $('#statCount').textContent=state.matches.filter(m=>Object.keys(m.stats||{}).length).length;
  $('#oddsCount').textContent=state.matches.filter(m=>m.odds && (m.odds.home||m.odds.draw||m.odds.away)).length;
  const next=state.matches.find(m=>!resultComplete(m)) || state.matches[0];
  $('#nextFixture').innerHTML=cardHtml(next, false);
  $('#upcomingList').innerHTML=state.matches.filter(m=>!resultComplete(m)).slice(0,8).map(m=>cardHtml(m,false)).join('');
}
function cardHtml(m, stats=true){
  return `<article class="match-card"><div class="match-top"><span>Match ${m.n} - ${m.stage}${m.group?' - Group '+m.group:''}</span><span>${m.date} ${m.time}</span></div><div class="scoreline"><span class="team">${m.home}</span><span class="scorebox">${resultComplete(m)?`${m.homeScore}-${m.awayScore}`:'v'}</span><span class="team">${m.away}</span></div><div class="muted">${m.venue} - ${m.tv}</div>${stats?statsHtml(m):''}</article>`;
}
function statValue(m,k){return (m.stats&&m.stats[k]) || ''}
function statsHtml(m){
  const keys=['possession','shots','shotsOnTarget','corners','xg','fouls','yellowCards','redCards'];
  const labels={possession:'Possession',shots:'Shots',shotsOnTarget:'Shots on target',corners:'Corners',xg:'xG',fouls:'Fouls',yellowCards:'Yellow cards',redCards:'Red cards'};
  return `<div class="stats">${keys.map(k=>`<div class="stat-row"><span>${labels[k]}</span><span>${statValue(m,k)||'TBC'}</span><span></span></div>`).join('')}</div>`;
}
function renderFixtures(){
  $('#fixturesTable').innerHTML = `<thead><tr><th>No</th><th>Date</th><th>Time</th><th>Stage</th><th>Group</th><th>Home</th><th>Score</th><th>Away</th><th>Venue</th><th>TV</th><th>Status</th></tr></thead><tbody>${filteredMatches().map(m=>`<tr><td>${m.n}</td><td>${m.date}</td><td>${m.time}</td><td>${m.stage}</td><td>${m.group||''}</td><td class="team">${m.home}</td><td><input class="score-input" data-no="${m.n}" data-field="homeScore" value="${m.homeScore}"> - <input class="score-input" data-no="${m.n}" data-field="awayScore" value="${m.awayScore}"></td><td class="team">${m.away}</td><td>${m.venue}</td><td><input data-no="${m.n}" data-field="tv" value="${m.tv}"></td><td><select data-no="${m.n}" data-field="status"><option ${m.status==='Scheduled'?'selected':''}>Scheduled</option><option ${m.status==='Live'?'selected':''}>Live</option><option ${m.status==='FT'?'selected':''}>FT</option></select></td></tr>`).join('')}</tbody>`;
  bindTableInputs();
}
function bindTableInputs(){
  $$('[data-no][data-field]').forEach(el=>el.onchange=e=>{const m=byNo(e.target.dataset.no); m[e.target.dataset.field]=e.target.value; if(resultComplete(m)&&m.status==='Scheduled')m.status='FT'; saveData(); renderAll();});
  $$('[data-no][data-odds]').forEach(el=>el.onchange=e=>{const m=byNo(e.target.dataset.no); m.odds=m.odds||{}; m.odds[e.target.dataset.odds]=e.target.value; saveData(); renderDashboard();});
}
function renderOdds(){
  $('#oddsTable').innerHTML = `<thead><tr><th>No</th><th>Match</th><th>Bookmaker</th><th>Home win</th><th>Draw</th><th>Away win</th><th>Live stats summary</th></tr></thead><tbody>${filteredMatches().map(m=>`<tr><td>${m.n}</td><td><strong>${m.home}</strong> v <strong>${m.away}</strong><br><span class="muted">${m.date} ${m.time}</span></td><td><input data-no="${m.n}" data-odds="bookmaker" value="${m.odds?.bookmaker||''}"></td><td><input data-no="${m.n}" data-odds="home" value="${m.odds?.home||''}"></td><td><input data-no="${m.n}" data-odds="draw" value="${m.odds?.draw||''}"></td><td><input data-no="${m.n}" data-odds="away" value="${m.odds?.away||''}"></td><td>${statValue(m,'shots')?'Shots '+statValue(m,'shots'):'TBC'}</td></tr>`).join('')}</tbody>`;
  bindTableInputs();
}
function renderTv(){
  $('#tvTable').innerHTML = `<thead><tr><th>Date</th><th>Time</th><th>Match</th><th>Stage</th><th>Venue</th><th>UK TV</th></tr></thead><tbody>${filteredMatches().map(m=>`<tr><td>${m.date}</td><td>${m.time}</td><td><strong>${m.home}</strong> v <strong>${m.away}</strong></td><td>${m.stage}</td><td>${m.venue}</td><td>${m.tv}</td></tr>`).join('')}</tbody>`;
}
function renderLive(){ $('#liveCards').innerHTML = filteredMatches().map(m=>cardHtml(m,true)).join(''); }
function renderStandings(){
  const groups = [...new Set(state.matches.filter(m=>m.group).map(m=>m.group))].sort();
  $('#standings').innerHTML = groups.map(g=>standingCard(g)).join('');
}
function blankTeam(t){ return {team:t,P:0,W:0,D:0,L:0,GF:0,GA:0,GD:0,Pts:0}; }
function standingCard(g){
  const matches=state.matches.filter(m=>m.group===g); const table={}; matches.forEach(m=>{table[m.home]??=blankTeam(m.home); table[m.away]??=blankTeam(m.away); if(resultComplete(m)){const h=Number(m.homeScore),a=Number(m.awayScore),ht=table[m.home],at=table[m.away]; ht.P++;at.P++;ht.GF+=h;ht.GA+=a;at.GF+=a;at.GA+=h;if(h>a){ht.W++;at.L++;ht.Pts+=3}else if(a>h){at.W++;ht.L++;at.Pts+=3}else{ht.D++;at.D++;ht.Pts++;at.Pts++} ht.GD=ht.GF-ht.GA; at.GD=at.GF-at.GA;}});
  const rows=Object.values(table).sort((a,b)=>b.Pts-a.Pts||b.GD-a.GD||b.GF-a.GF||a.team.localeCompare(b.team));
  return `<section class="standing-card"><h2>Group ${g}</h2><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.team}</td><td>${r.P}</td><td>${r.W}</td><td>${r.D}</td><td>${r.L}</td><td>${r.GD}</td><td><strong>${r.Pts}</strong></td></tr>`).join('')}</tbody></table></section>`;
}
function renderBracket(){
  const stages=['Round of 32','Round of 16','Quarter-final','Semi-final','Final'];
  $('#bracketGrid').innerHTML = stages.map(s=>`<div class="round"><h3>${s}</h3>${state.matches.filter(m=>m.stage===s).map(m=>`<div class="bracket-match"><small>Match ${m.n}</small><div class="${winner(m)===m.home?'winner':''}">${m.home} ${resultComplete(m)?m.homeScore:''}</div><div class="${winner(m)===m.away?'winner':''}">${m.away} ${resultComplete(m)?m.awayScore:''}</div></div>`).join('')}</div>`).join('');
}
function winner(m){ if(!resultComplete(m))return ''; const h=Number(m.homeScore), a=Number(m.awayScore); return h>a?m.home:a>h?m.away:''; }
async function syncLiveStats(){
  if(!settings.provider || settings.provider==='none'){ updateStatus('Choose a live data provider in Settings', false); return; }
  updateStatus('Refreshing live stats...', false);
  try{
    const liveCandidates = state.matches.filter(m => ['Live','Scheduled'].includes(m.status)).slice(0,12);
    for(const m of liveCandidates){ const update = await fetchMatchUpdate(m); if(update) Object.assign(m, mergeUpdate(m, update)); }
    saveData(); renderAll(); updateStatus('Live stats refreshed', true); $('#lastUpdated').textContent='Last updated: '+new Date().toLocaleString();
  }catch(err){ console.error(err); updateStatus('Live refresh failed. Check API key or proxy.', false); }
}
async function fetchMatchUpdate(match){
  if(settings.proxyUrl){
    const url = `${settings.proxyUrl}?provider=${encodeURIComponent(settings.provider)}&date=${match.date}&home=${encodeURIComponent(match.home)}&away=${encodeURIComponent(match.away)}`;
    const r = await fetch(url); if(!r.ok) throw new Error('Proxy error'); return await r.json();
  }
  if(settings.provider==='api-football') return await fetchApiFootball(match);
  if(settings.provider==='sportmonks') return await fetchSportmonks(match);
  return null;
}
async function fetchApiFootball(match){
  const headers={'x-apisports-key':settings.apiKey};
  const searchUrl=`https://v3.football.api-sports.io/fixtures?date=${match.date}&team=${encodeURIComponent(match.home)}`;
  const found=await fetch(searchUrl,{headers}).then(r=>r.json());
  const item=(found.response||[]).find(x => [x.teams?.home?.name,x.teams?.away?.name].join(' ').toLowerCase().includes(match.away.toLowerCase()));
  if(!item) return null;
  const id=item.fixture.id;
  const [stats,odds]=await Promise.all([
    fetch(`https://v3.football.api-sports.io/fixtures/statistics?fixture=${id}`,{headers}).then(r=>r.json()),
    fetch(`https://v3.football.api-sports.io/odds?fixture=${id}`,{headers}).then(r=>r.json()).catch(()=>null)
  ]);
  return normalizeApiFootball(item, stats, odds);
}
function normalizeApiFootball(item, stats, odds){
  const pair = (stats.response||[]).map(t=>({team:t.team?.name, data:Object.fromEntries((t.statistics||[]).map(s=>[s.type,s.value]))}));
  const a=pair[0]?.data||{}, b=pair[1]?.data||{}; const val=k=>`${a[k]??'TBC'} - ${b[k]??'TBC'}`;
  return {apiId:item.fixture?.id, status:item.fixture?.status?.short==='FT'?'FT':item.fixture?.status?.short==='NS'?'Scheduled':'Live', homeScore:item.goals?.home ?? '', awayScore:item.goals?.away ?? '', stats:{possession:val('Ball Possession'),shots:val('Total Shots'),shotsOnTarget:val('Shots on Goal'),corners:val('Corner Kicks'),fouls:val('Fouls'),yellowCards:val('Yellow Cards'),redCards:val('Red Cards')}};
}
async function fetchSportmonks(match){
  const url=`https://api.sportmonks.com/v3/football/fixtures/search/${encodeURIComponent(match.home)}?api_token=${encodeURIComponent(settings.apiKey)}&include=statistics;participants;scores`;
  const data=await fetch(url).then(r=>r.json());
  return normalizeSportmonks(data, match);
}
function normalizeSportmonks(data, match){
  const item=(data.data||[]).find(x=>JSON.stringify(x).toLowerCase().includes(match.away.toLowerCase()));
  if(!item) return null;
  return {apiId:item.id, status:item.state?.short_name || 'Live', stats:{possession:'See provider payload',shots:'See provider payload',shotsOnTarget:'See provider payload'}};
}
function mergeUpdate(m,u){
  const out={...m}; ['apiId','status','homeScore','awayScore'].forEach(k=>{ if(u[k]!==undefined && u[k]!==null && u[k] !== '') out[k]=u[k]; });
  out.stats={...(m.stats||{}),...(u.stats||{})}; out.odds={...(m.odds||{}),...(u.odds||{})}; return out;
}
function updateStatus(msg, ok){ const el=$('#liveStatus'); el.textContent=msg; el.className='pill '+(ok?'ok':'warn'); }
function exportJson(){ const blob=new Blob([JSON.stringify({state,settings:{...settings,apiKey:''}},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='world-cup-2026-data.json'; a.click(); URL.revokeObjectURL(a.href); }
function importJson(e){ const file=e.target.files[0]; if(!file)return; const reader=new FileReader(); reader.onload=()=>{const payload=JSON.parse(reader.result); state=payload.state||payload; saveData(); renderAll();}; reader.readAsText(file); }
function resetData(){ if(confirm('Reset all local scores, odds and stats?')){ localStorage.removeItem(LS_DATA); state=loadData(); renderAll(); } }
init();
