(function dashboardUI(){
  'use strict';
  const get=id=>document.getElementById(id);
  const paths={
    overview:'M3 3h7v9H3z M14 3h7v5h-7z M3 16h7v5H3z M14 12h7v9h-7z',
    sessions:'M8 5H5a2 2 0 0 0-2 2v13h18V7a2 2 0 0 0-2-2h-3 M8 3h8v4H8z M7 13l2 2 4-4 M15 13h2',
    locations:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    districts:'M3 21h18 M5 17v-5h3v5 M11 17V3h3v14 M17 17V8h3v9',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M7 3v4 M17 3v4 M3 10h18 M8 14h.5 M12 14h.5 M16 14h.5 M8 17h.5 M12 17h.5',
    resources:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    gallery:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2z M3 17l5-5 4 4 4-5 5 6 M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
    download:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',menu:'M3 6h18 M3 12h18 M3 18h18',close:'M6 6l12 12 M18 6 6 18',
    filter:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',refresh:'M20 11a8 8 0 1 0-2 7 M20 5v6h-6',
    compare:'M3 4h7v16H3z M14 4h7v16h-7z',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
    external:'M6 18 18 6 M7 6h11v11',expand:'M4 10V4h6 M14 4h6v6 M20 14v6h-6 M10 20H4v-6',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
    target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    play:'M7 4v16l13-8z',pause:'M8 5v14 M16 5v14',present:'M3 4h18v13H3z M12 17v4 M8 21h8 M10 8v5l4-2.5z',
    sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4',asc:'M12 20V4M6 10l6-6 6 6',desc:'M12 4v16m-6-6 6 6 6-6',
    trend:'M3 18l7-8 4 4 7-9 M14 5h7v7'
  };
  function icon(key){
    return `<svg class="ui-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[key]||paths.next}"/></svg>`;
  }
  function icons(){
    document.querySelectorAll('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
    document.querySelectorAll('.navbtn[data-section],.mobile-tab[data-section]').forEach(el=>{
      const svg=icon(el.dataset.section);
      const slot=el.querySelector('.navicon');
      if(slot){slot.innerHTML=svg;slot.setAttribute('aria-hidden','true')}
      else if(el.querySelector('svg'))el.querySelector('svg').outerHTML=svg;
    });
  }
  const number=n=>Number.isFinite(n)?n.toLocaleString('en-LK',{maximumFractionDigits:1}):'—';
  const pct=n=>Number.isFinite(n)?n.toFixed(1)+'%':'—';
  const attendance=n=>Number.isFinite(n)?n.toFixed(1):'—';
  const rank=a=>a.rank?`<span class="ui-rank" aria-label="Rank ${a.rank}">${a.rank}</span>`:'—';
  const bar=(n,max=100)=>`<span class="ui-track" aria-hidden="true"><span style="width:${Math.min(100,Math.max(0,n*100/(max||1)))}%"></span></span>`;
  const dialog=get('area-dialog'), content=get('area-content');
  let snapshot;
  function openDialog(kicker,title,html){
    get('area-kicker').textContent=kicker;
    get('area-title').textContent=title;
    content.innerHTML=html;
    dialog.showModal();
    content.scrollTop=0;
  }
  function breakdown(card,field){
    const areas=snapshot().areas;
    const title=card.querySelector('.metric-label').textContent;
    const total=card.querySelector('.metric-num').textContent;
    const columns={
      target:['Target youth','Share of target',a=>pct(a.target && a.target*100/national)],
      trained:['Youth trained','Target reached',a=>pct(a.coverage)],
      completed:['Completed','Youth trained',a=>number(a.trained)],
      coverage:['Target reached','Trained / Target',a=>number(a.trained)+' / '+number(a.target)]
    };
    const national=Number(total.replace(/,/g,''));
    const [value,secondary,describe]=columns[field];
    const rows=areas.slice().sort((a,b)=>(b[field]??-1)-(a[field]??-1)||a.name.localeCompare(b.name));
    const max=field==='coverage'?100:Math.max(1,...rows.map(a=>a[field]||0));
    const msg={target:'Share is calculated against the national youth target.',trained:'Target reached is the percentage of each area’s youth target.',completed:'Only reported completions are counted.',coverage:'Target reached is youth trained divided by the area target.'};
    openDialog('Programme at a glance',title+' · '+total,!areas.length?'<p>District figures are unavailable in this update.</p>':
      `<p>${msg[field]} A dash means the figure is unavailable.</p>
      <label class="ui-search">${icon('search')}<input id="area-find" type="search" class="input" aria-label="Find a reporting area" placeholder="Find a reporting area"></label>
      <table class="ui-table"><thead><tr><th>Area</th><th>${value}</th><th>${secondary}</th></tr></thead><tbody>
      ${rows.map(a=>`<tr><th scope="row">${a.name}</th><td><strong>${field==='coverage'?pct(a.coverage):number(a[field])}</strong>${a[field]==null?'':bar(a[field],max)}</td><td>${describe(a)}</td></tr>`).join('')}
      </tbody></table><p id="area-empty" hidden>No matching reporting areas.</p>`);
    if(areas.length)get('area-find').oninput=e=>{
      const term=e.target.value.trim().toLowerCase();
      content.querySelectorAll('tbody tr').forEach(tr=>tr.hidden=!tr.cells[0].textContent.toLowerCase().includes(term));
      get('area-empty').hidden=!!content.querySelector('tbody tr:not([hidden])');
    };
  }
  function compare(){
    const {selected,areas}=snapshot();
    if(areas.length<2)return openDialog('District performance','Compare reporting areas','<p>District data is unavailable in this update.</p>');
    const sorted=areas.slice().sort((a,b)=>(b.coverage??-1)-(a.coverage??-1));
    const left=areas.find(a=>a.name===selected)||sorted[0],right=sorted.find(a=>a!==left);
    function picker(area,i){
      return `<label>Area ${i}<select id="compare-${i}" class="select">${areas.map((a,j)=>`<option value="${j}"${a===area?' selected':''}>${a.name}</option>`).join('')}</select></label>`;
    }
    openDialog('District performance','Compare reporting areas',
      `<div class="ui-pair">${picker(left,1)}${picker(right,2)}</div>
      <div id="compare-body" aria-live="polite"></div>
      <p>Average attendance is youth trained per completed session. National rank uses the percentage of the youth target reached. Areas need a target and reported training to qualify. Ties share a rank. A dash indicates an unavailable figure.</p>`);
    const fields=[
      ['National rank',rank],['Target reached',a=>pct(a.coverage)+(a.coverage==null?'':bar(a.coverage))],
      ['Target youth',a=>number(a.target)],['Youth trained',a=>number(a.trained)],
      ['Youth remaining',a=>number(a.remaining)],
      ['Average attendance',a=>attendance(a.average)],
      ['Completed sessions',a=>number(a.completed)],['Last training',a=>a.lastLabel],
      ['Upcoming sessions',a=>number(a.upcoming)],
      ['Past · unconfirmed',a=>number(a.overdue)],['Date TBC',a=>number(a.undated)]
    ];
    const selectors=[get('compare-1'),get('compare-2')];
    function draw(){
      selectors.forEach((sel,i)=>Array.from(sel.options).forEach(o=>o.disabled=o.value===selectors[1-i].value));
      const [a,b]=selectors.map(s=>areas[s.value]);
      get('compare-body').innerHTML=`<table class="ui-table ui-compare"><thead><tr><th>Measure</th><th>${a.name}</th><th>${b.name}</th></tr></thead><tbody>
        ${fields.map(([label,format])=>`<tr><th scope="row">${label}</th><td>${format(a)}</td><td>${format(b)}</td></tr>`).join('')}</tbody></table>`;
    }
    selectors.forEach(s=>s.onchange=draw);
    draw();
  }
  function toggle(button,panel){
    panel.hidden=!panel.hidden;
    button.setAttribute('aria-expanded',String(!panel.hidden));
    return !panel.hidden;
  }
  function bind(read){
    snapshot=read;
    document.querySelectorAll('.home-kpis .metric').forEach((card,i)=>{
      const button=document.createElement('button');
      button.className='ui-metric-open';
      button.type='button';
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-label','View '+card.querySelector('.metric-label').textContent.toLowerCase()+' by reporting area');
      button.setAttribute('aria-describedby',card.querySelector('.metric-num').id);
      button.innerHTML=icon('external');
      button.onclick=()=>breakdown(card,['target','trained','completed','coverage'][i]);
      card.appendChild(button);
    });
    get('dp-compare').onclick=compare;
    dialog.onclick=e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    };
    get('map-toggle').onclick=e=>toggle(e.currentTarget,get('map-advanced'));
    get('edu-preview').onclick=e=>{
      const frame=get('edu-reader').querySelector('iframe');
      const open=toggle(e.currentTarget,get('edu-reader'));
      e.currentTarget.innerHTML=icon(open?'close':'resources')+(open?'Close preview':'Read online');
      if(open&&!frame.hasAttribute('src'))frame.src=frame.dataset.src;
      if(open)get('edu-reader').scrollIntoView({block:'nearest'});
    };
    const cover=get('edu-cover');
    function fallback(){
      if(cover.dataset.fallback){
        cover.src=cover.dataset.fallback;
        delete cover.dataset.fallback;
      }else{
        cover.hidden=true;
        cover.nextElementSibling.hidden=false;
      }
    }
    cover.onerror=fallback;
    if(cover.complete&&!cover.naturalWidth)fallback();
    icons();
  }
  document.addEventListener('DOMContentLoaded',icons);
  window.ProgrammeUI={icon,rank,bind,snapshot:()=>snapshot(),number,attendance,bar,pct};
})();

// Keep the explorer's styles, filters and dialogs local to the Training sessions tab.
// The register is the sole source of attendance and actual dates.
window.ProgrammeUI.createSessionExplorer = function createSessionExplorer(host, template){
'use strict';
const root=host.attachShadow({mode:'open'});
root.appendChild(template.content.cloneNode(true));
const $=id=>root.getElementById(id);
const paths={
  compare:'M3 4h7v16H3z M14 4h7v16h-7z',
  filter:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  download:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  high:'M3 18l7-8 4 4 7-9 M14 5h7v7',
  low:'M3 6l7 8 4-4 7 9 M14 19h7v-7',
  down:'M6 9l6 6 6-6',close:'M6 6l12 12M6 18 18 6',
  details:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  sort:'M7 10l5-5 5 5M7 14l5 5 5-5',asc:'M6 15l6-6 6 6',desc:'M6 9l6 6 6-6'
};
function icon(name){return '<svg class="ico '+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'}
root.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>n==null?'—':n.toLocaleString('en-GB',{maximumFractionDigits:1});
const normal=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
const collate=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const dates=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const dayNames=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const dayOf=d=>new Date(d+'T00:00:00Z').getUTCDay();
const pretty=d=>d?dates.format(new Date(d+'T00:00:00Z')):'Not recorded';
const sum=a=>a.reduce((s,v)=>s+v,0);
const valid=n=>Number.isSafeInteger(n)&&n>=0;
let sessions=[], nationalMean=null, lastSnapshot;
function makeSession(row,i){
 const partner=row.cbo||row.assignedCbo||'';
 const division=row.ds||row.assignedDs||'';
 const shift=row.planned?Math.round((Date.parse(row.date)-Date.parse(row.planned))/86400000):null;
 const timing=shift===null?'nodate':shift===0?'same':shift>0?'later':'earlier';
 const weekday=dayOf(row.date);
 const r={...row,i,partner,division,shift,timing,weekday,assigned:!row.cbo&&!!partner};
 r.lookup=normal([r.id,r.venue,r.district,r.division,r.partner,r.date,pretty(r.date),dayNames[weekday]].join(' '));
 return r;
}
const timingText=r=>r.shift==null?'No linked date':r.shift===0?'On schedule':Math.abs(r.shift)+(Math.abs(r.shift)===1?' day ':' days ')+r.timing;
const partnerText=r=>r.partner+(r.assigned?' (assigned)':'')||'Not recorded';
const opt=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
function setOptions(id,all,list){
 const old=$(id).value,values=[...new Set(list.filter(Boolean))].sort(collate.compare);
 $(id).innerHTML=opt('',all)+values.map(v=>opt(v,v)).join('')+(list.some(v=>!v)?opt('~','Not recorded'):'');
 if([...$(id).options].some(x=>x.value===old))$(id).value=old;
}
function isMatch(value,filter){return !filter||value===filter||(filter==='~'&&!value)}
function divisions(){setOptions('division','All DS divisions',sessions.filter(r=>isMatch(r.district,$('district').value)).map(r=>r.division))}
[1,2,3,4,5,6,0].forEach(n=>$('day').add(new Option(dayNames[n],String(n))));
const filterFields={division:'DS division',from:'From',to:'To',day:'Day',timing:'Schedule',min:'Minimum',max:'Maximum',group:'Attendance'};
let matches=[],attended=[],mean=null,maximum=null,minimum=null,page=1;
const has=x=>$(x).value!=='';
const terms=()=> $('q').value.trim().split(/\s+/).map(normal).filter(Boolean);
function filterRows(){
 const words=terms(),f={};
 ['district','partner',...Object.keys(filterFields)].forEach(id=>f[id]=$(id).value);
 return sessions.filter(r=>{
   if(!isMatch(r.district,f.district)||!isMatch(r.partner,f.partner)||!isMatch(r.division,f.division))return false;
   if((f.from&&r.date<f.from)||(f.to&&r.date>f.to))return false;
   if(f.day&&f.day!==String(r.weekday)&&f.day!==(r.weekday===0||r.weekday===6?'weekend':'weekday'))return false;
   if(f.timing&&f.timing!==r.timing&&!(f.timing==='changed'&&r.shift!=null&&r.shift!==0))return false;
   if((f.min||f.max)&&(!valid(r.youth)||(f.min&&r.youth<+f.min)||(f.max&&r.youth>+f.max)))return false;
   if(f.group==='unknown'&&valid(r.youth)||f.group&&f.group!=='unknown'&&!valid(r.youth))return false;
   if(f.group==='above'&&!(r.youth>nationalMean)||f.group==='below'&&!(r.youth<nationalMean))return false;
   return words.every(w=>r.lookup.includes(w));
 });
}
function validation(){
 if(!$('min').validity.valid||!$('max').validity.valid)return 'Use whole numbers of zero or more for attendance.';
 if(has('min')&&has('max')&&+$('min').value>+$('max').value)return 'Minimum attendance must be less than or equal to the maximum.';
 if(has('from')&&has('to')&&$('from').value>$('to').value)return 'Choose a start date on or before the end date.';
 return '';
}
function orderRows(){
 const key=$('sort').value,dir=$('direction').value==='asc'?1:-1;
 const orders={date:['Newest first','Oldest first'],youth:['Highest first','Lowest first'],shift:['Latest vs plan','Earliest vs plan']};
 const labels=orders[key]||['Z to A','A to Z'];
 [...$('direction').options].forEach((o,i)=>o.textContent=labels[i]);
 matches.sort((a,b)=>{
   const u=a[key],v=b[key],unknown=x=>x==null||x==='';
   if(unknown(u)!==unknown(v))return unknown(u)?1:-1;
   const diff=unknown(u)?0:typeof u==='number'?u-v:collate.compare(u,v);
   return dir*diff||b.date.localeCompare(a.date)||collate.compare(a.id,b.id)||a.i-b.i;
 });
 root.querySelectorAll('[data-sort]').forEach(b=>{
   const active=b.dataset.sort===key,th=b.parentElement;
   if(active)th.setAttribute('aria-sort',dir===1?'ascending':'descending');else th.removeAttribute('aria-sort');
   b.querySelector('svg')?.remove();b.insertAdjacentHTML('beforeend',icon(active?$('direction').value:'sort'));
 });
}
function extreme(id,value){
 const high=id==='high',label=high?'Highest attendance':'Lowest attendance';
 const group=valid(value)?matches.filter(r=>r.youth===value):[];
 const btn=$(id),first=group[0];
 const title=!first?'No attendance data':group.length===1?first.venue||first.district||'Venue not recorded':group.length+' sessions tied';
 const sub=!first?'':group.length===1?[first.district,pretty(first.date)].filter(Boolean).join(' · '):new Set(group.map(r=>r.district)).size===1?first.district:'Across '+new Set(group.map(r=>r.district)).size+' districts';
 btn.innerHTML='<b>'+number(value)+'</b><span class="box"><small>'+icon(id)+label+'</small><strong>'+esc(title)+'</strong><span class="sub">'+esc(sub)+'</span></span>';
 btn.disabled=!first;
 btn.title=label+' · '+title+' · Sort by attendance, '+(high?'highest first':'lowest first');
}
function renderSummary(){
 attended=matches.map(r=>r.youth).filter(valid).sort((a,b)=>a-b);
 const n=attended.length,mid=Math.floor(n/2);
 maximum=n?attended[n-1]:null;minimum=n?attended[0]:null;mean=n?sum(attended)/n:null;
 $('kCount').textContent=number(matches.length);
 $('kTotal').textContent=number(n?sum(attended):null);
 $('kMean').textContent=mean==null?'—':mean.toFixed(1);
 $('kMedian').textContent=number(!n?null:n%2?attended[mid]:(attended[mid-1]+attended[mid])/2);
 extreme('high',maximum);extreme('low',minimum);
 const absent=matches.length-n;
 $('missing').hidden=!absent;$('missing').textContent='Attendance statistics exclude '+absent+(absent===1?' session with no count.':' sessions with no count.');
}
function renderChips(){
 const active=Object.keys(filterFields).filter(has);
 $('badge').textContent=active.length;$('badge').hidden=!active.length;
 $('chips').hidden=!active.length||!$('advancedFields').hidden;
 $('chips').innerHTML=active.map(id=>{
   const el=$(id),value=el.tagName==='SELECT'?el.selectedOptions[0].textContent:el.type==='date'?pretty(el.value):el.value;
   const label=filterFields[id]+' · '+value;
   return '<button type="button" data-remove="'+id+'" aria-label="Remove '+esc(label)+'">'+esc(label)+icon('close')+'</button>';
 }).join('');
}
function partnerBadge(r){
 return '<span class="partner '+(r.partner==='St John'?'john':r.partner==='SLSM'?'slsm':'')+'">'+esc(r.partner||'—')+'</span>'+(r.assigned?'<span class="secondary">Assigned</span>':'');
}
function listItem(r){
 const w=maximum?100*r.youth/maximum:0;
 return '<tr data-open="'+r.i+'"><td class="when"><time datetime="'+r.date+'">'+pretty(r.date)+'</time><span class="secondary">'+dayNames[r.weekday]+'</span></td>'+
 '<td class="venue">'+esc(r.venue||'Venue not recorded')+'<span class="secondary code">'+esc(r.id||'ID not recorded')+'</span></td>'+
 '<td class="location">'+esc(r.district||'—')+'<span class="secondary">'+esc(r.division?r.division+' DS':'DS not recorded')+'</span></td>'+
 '<td>'+partnerBadge(r)+'</td><td class="timing '+r.timing+'" title="Scheduled date · '+esc(pretty(r.planned))+'">'+timingText(r)+'</td>'+
 '<td><div class="numbers"><b>'+number(r.youth)+'</b>'+(valid(r.youth)?'<span title="Attendance relative to the highest in this selection" class="track" aria-hidden="true"><i style="width:'+w+'%"></i></span>':'')+'</div></td>'+
 '<td><button class="open" aria-label="View details for '+esc(r.id||r.venue||pretty(r.date))+'" aria-haspopup="dialog">'+icon('details')+'</button></td></tr>';
}
function renderPage(){
 const count=matches.length,per=$('per').value==='all'?Math.max(1,count):+$('per').value;
 const pages=Math.max(1,Math.ceil(count/per));page=Math.min(Math.max(1,page),pages);
 const start=(page-1)*per;
 $('rows').innerHTML=matches.slice(start,start+per).map(listItem).join('');
 $('pages').textContent='Page '+page+' of '+pages;
 $('prev').disabled=page===1;$('next').disabled=page===pages;
 $('matched').innerHTML='<b>'+number(count)+'</b> of '+number(sessions.length)+' completed sessions';
 $('compare').disabled=count<2;$('export').disabled=!count;
 $('results').hidden=!count;$('warning').hidden=!!count;
 $('noText').textContent=validation()||'No sessions match these filters.';
}
function refresh(keepPage=false){
 if(keepPage!==true)page=1;
 matches=validation()?[]:filterRows();
 orderRows();renderChips();renderSummary();renderPage();
}
const dialog=$('detail');
function heading(r){
 return '<div class="pair-head"><div><strong>'+esc(r.district)+'</strong><span class="secondary">'+esc(r.id)+'</span></div><div class="stat"><span class="big">'+number(r.youth)+'</span><small>participants</small></div></div>';
}
function infoTable(list,group){
 const counts=group.map(r=>r.youth).filter(valid),avg=counts.length?sum(counts)/counts.length:null;
 function diff(r){
   if(!valid(r.youth)||avg==null)return '—';
   const v=+(r.youth-avg).toFixed(1);
   return v===0?'At average':number(Math.abs(v))+(v>0?' above':' below');
 }
 function rank(r){
   if(!valid(r.youth))return '—';
   return (1+counts.filter(n=>n>r.youth).length)+' of '+counts.length+(counts.filter(n=>n===r.youth).length>1?' · tied':'');
 }
 const entries=[
  ['Venue',r=>r.venue||'Not recorded'],['Training date',r=>dayNames[r.weekday]+', '+pretty(r.date)],
  ['DS division',r=>r.division?r.division+(r.ds?'':' (assigned)'):'Not recorded'],
  ['CBO',partnerText],['Scheduled date',r=>pretty(r.planned)],['Compared with plan',timingText],
  ['Attendance rank',rank],['vs. average ('+(avg==null?'—':avg.toFixed(1))+')',diff]
 ];
 return entries.map(([label,value])=>'<div class="info-row"><span>'+esc(label)+'</span>'+list.map(r=>'<strong>'+esc(value(r))+'</strong>').join('')+'</div>').join('');
}
let comparisonPool=[];
function showDialog(single,label,title){
 dialog.classList.toggle('single',single);
 $('dialogLabel').textContent=label;$('detailTitle').textContent=title;
 if(!dialog.open){dialog.showModal();host.setAttribute('data-dialog-open','')}
 else $('close').focus({preventScroll:true});
 dialog.scrollTop=0;
}
function detail(r){
 comparisonPool=matches;
 $('detailBody').innerHTML=heading(r)+infoTable([r],comparisonPool)+'<p class="gap">Rank and average use reported attendance in the current selection.</p>'+
 (comparisonPool.length>1?'<div class="dialog-action"><button class="btn primary" data-with="'+r.i+'">'+icon('compare')+'Compare with another session</button></div>':'');
 showDialog(true,'Session register',r.id||'Session details');
}
function compare(pool,first){
 if(pool.length<2)return;
 comparisonPool=pool;
 const sorted=pool.slice().sort((a,b)=>(b.youth??-1)-(a.youth??-1)||b.date.localeCompare(a.date)||collate.compare(a.id,b.id));
 const a=first||sorted[0],b=sorted.filter(r=>r!==a&&valid(r.youth)).at(-1)||sorted.find(r=>r!==a);
 const list=pool.slice().sort((a,b)=>collate.compare(a.district,b.district)||collate.compare(a.id,b.id));
 const options=list.map(r=>opt(r.i,[r.id,r.district,pretty(r.date),r.venue].filter(Boolean).join(' · '))).join('');
 $('detailBody').innerHTML='<div class="choose"><label>First session<select id="first">'+options+'</select></label><label>Second session<select id="second">'+options+'</select></label></div><div id="compared"></div>';
 $('first').value=a.i;$('second').value=b.i;
 showDialog(false,pool.length+' sessions in selection','Compare sessions');
 renderComparison();
}
function renderComparison(){
 const a=sessions[+$('first').value],b=sessions[+$('second').value];
 for(const id of ['first','second']){
  const chosen=id==='first'?b:a;
  [...$(id).options].forEach(o=>o.disabled=+o.value===chosen.i);
 }
 const gap=valid(a.youth)&&valid(b.youth)?Math.abs(a.youth-b.youth):null;
 const label=r=>r.id||r.venue||pretty(r.date);
 const description=gap==null?'A count is missing for this comparison.':!gap?'Both sessions had the same attendance.':label(a.youth>b.youth?a:b)+' had '+number(gap)+' more participant'+(gap===1?'':'s')+' than '+label(a.youth>b.youth?b:a)+'.';
 $('compared').innerHTML='<div class="metrics-pair">'+heading(a)+heading(b)+'</div><p class="gap" role="status">'+esc(description)+'</p>'+infoTable([a,b],comparisonPool)+'<p class="gap">Rank and average use reported attendance in this selection.</p>';
}
function exportCSV(){
 if(!matches.length)return;
 const headers=['Session ID','Training date','Day','District','DS division','DS source','Venue','CBO','CBO source','Participants','Scheduled date','Days from plan','Schedule comparison'];
 const values=matches.map(r=>[r.id,r.date,dayNames[r.weekday],r.district,r.division,r.ds?'Register':r.assignedDs?'Schedule':'',r.venue,r.partner,r.assigned?'District assignment':r.partner?'Register':'',r.youth,r.planned,r.shift,timingText(r)]);
 function cell(v){
   const value=String(v??'');
   const text=typeof v==='string'&&/^[\s\uFEFF]*[=+\-@\t\r]/.test(value)?"'"+value:value;
   return '"'+text.replace(/"/g,'""')+'"';
 }
 const csv=[headers,...values].map(row=>row.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=url;a.download='NYFA_completed_sessions.csv';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function sortBy(key,direction){
 const dir=direction||($('sort').value===key?($('direction').value==='desc'?'asc':'desc'):['date','youth','shift'].includes(key)?'desc':'asc');
 $('sort').value=key;$('direction').value=dir;refresh();
}
function reset(){
 $('filters').reset();divisions();$('sort').value='youth';$('direction').value='desc';refresh();
}
function toggle(trigger,panel){
 const open=$(panel).hidden;
 $(panel).hidden=!open;$(trigger).setAttribute('aria-expanded',String(open));
}
$('filters').onsubmit=e=>e.preventDefault();
$('filters').oninput=e=>{if(e.target.tagName==='INPUT')refresh()};
$('filters').onchange=e=>{if(e.target.tagName==='SELECT'){if(e.target.id==='district')divisions();refresh()}};
$('advanced').onclick=()=>{toggle('advanced','advancedFields');renderChips()};
$('chips').onclick=e=>{const btn=e.target.closest('[data-remove]');if(btn){$(btn.dataset.remove).value='';refresh();$('advanced').focus()}};
$('clear').onclick=reset;$('resetAll').onclick=reset;
$('sort').onchange=()=>sortBy($('sort').value,['youth','shift','date'].includes($('sort').value)?'desc':'asc');
$('direction').onchange=()=>refresh();
root.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>sortBy(b.dataset.sort));
$('high').onclick=()=>sortBy('youth','desc');$('low').onclick=()=>sortBy('youth','asc');
function changePage(delta){page+=delta;renderPage();$('viewbar').scrollIntoView({block:'start'})}
$('prev').onclick=()=>changePage(-1);$('next').onclick=()=>changePage(1);$('per').onchange=()=>{page=1;changePage(0)};
$('compare').onclick=()=>compare(matches);
$('export').onclick=exportCSV;
root.addEventListener('click',e=>{
 const item=e.target.closest('[data-open]');if(item)detail(sessions[+item.dataset.open]);
 const withBtn=e.target.closest('[data-with]');if(withBtn)compare(comparisonPool,sessions[+withBtn.dataset.with]);
});
$('close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{host.removeAttribute('data-dialog-open');$('detailBody').replaceChildren();comparisonPool=[]});
dialog.addEventListener('change',e=>{if(e.target.id==='first'||e.target.id==='second')renderComparison()});
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
function update(source, completedTotal){
 // Do not reset an open comparison, filters or pagination on a routine poll.
 const signature=JSON.stringify([source,completedTotal]);
 if(signature===lastSnapshot)return;
 if(dialog.open)dialog.close();
 comparisonPool=[];
 sessions=(source||[]).map(makeSession);
 $('no-register').hidden=!!sessions.length;
 $('explorer-content').hidden=!sessions.length;
 if(sessions.length){
   const national=sessions.map(r=>r.youth).filter(valid);
   nationalMean=national.length?sum(national)/national.length:null;
   const assigned=sessions.filter(r=>r.assigned).length;
   $('sourceNote').hidden=!assigned;
   $('sourceNote').textContent=number(assigned)+(assigned===1?' session uses':' sessions use')+
     ' the district’s assigned CBO because the register entry is blank.';
   const excluded=completedTotal-sessions.length;
   $('more-source').hidden=!(excluded>0);
   $('more-source').textContent=excluded+(excluded===1?' report is':' reports are')+
     ' excluded because the training date is missing, invalid or in the future.';
   setOptions('district','All districts',sessions.map(r=>r.district));
   setOptions('partner','All CBOs',sessions.map(r=>r.partner));
   divisions();
   refresh(true);
 }else{
   matches=[];
   $('rows').replaceChildren();
   $('export').disabled=true;
   $('compare').disabled=true;
 }
 lastSnapshot=signature;
}
return {
  update,
  canCompare:id=>sessions.length>1 && sessions.some(r=>r.id===id),
  compareById(id){
    const record=sessions.find(r=>r.id===id);
    if(record)compare(sessions,record);
  }
};
};
