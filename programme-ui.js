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
