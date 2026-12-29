/* NYFA district albums. Only the existing approved gallery feed is used.
 * Fixed-ratio previews keep the grid even. The viewer always shows the complete photo. */
(function () {
  'use strict';

  function start() {
    var section = document.getElementById('sec-gallery');
    if (!section || document.getElementById('nyfa-albums-v2')) return;

    var css = document.createElement('style');
    css.textContent = `
      #sec-gallery.nyfa-albums-enabled :is(.nyg-hero,.nyg-tools,#nyg-grid,#nyg-message,#nyg-more),
      #nyfa-albums-v2 [hidden],#nyfa-album-modal-v2 [hidden]{display:none!important}
      #nyfa-albums-v2{color:#103a41;margin:12px auto 36px;container-type:inline-size}
      #nyfa-albums-v2 .na-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:10px 0 22px}
      #nyfa-albums-v2 .na-title{margin:0;color:#103a41;font:400 clamp(32px,3.8vw,52px)/1.08 'Josefin Sans','Century Gothic',Manrope,sans-serif;letter-spacing:-.025em;scroll-margin-top:12px}
      #nyfa-albums-v2 .na-description{font-size:14px;color:#48646a;margin:6px 0 0}
      #nyfa-albums-v2 .na-actions{display:flex;align-items:center;gap:14px}
      #nyfa-albums-v2 button{font:inherit;cursor:pointer;color:inherit;background:none;border:0;padding:0}
      #nyfa-albums-v2 .na-action{display:inline-flex;gap:7px;align-items:center;justify-content:center;min-height:42px;padding:0 12px;font-size:14px;font-weight:650;color:#12615d}
      #nyfa-albums-v2 .na-action:hover{text-decoration:underline;text-underline-offset:4px}
      #nyfa-albums-v2 .na-action svg{width:18px;height:18px;flex:none}
      #nyfa-albums-v2 .na-grid{display:grid;gap:25px 20px;grid-template-columns:repeat(4,minmax(0,1fr));align-items:start}
      #nyfa-albums-v2 .na-card{display:block;min-width:0;width:100%;text-align:left;border-radius:12px}
      #nyfa-albums-v2 .na-image{
        position:relative;isolation:isolate;overflow:hidden;width:100%;aspect-ratio:4/3;
        border-radius:12px;background:#d4e1e4;box-shadow:0 2px 6px #11343b0c
      }
      #nyfa-albums-v2 .na-image img{
        position:absolute;inset:0;width:100%;height:100%;display:block;
        object-fit:cover;object-position:50% 32%;transition:transform .35s ease
      }
      #nyfa-albums-v2 .na-caption{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:10px 1px 0}
      #nyfa-albums-v2 .na-caption strong{font:700 17px/1.3 Manrope,sans-serif;letter-spacing:-.02em;overflow-wrap:anywhere}
      #nyfa-albums-v2 .na-caption span{font-size:13px;color:#48646a;white-space:nowrap;font-variant-numeric:tabular-nums}
      #nyfa-albums-v2 .na-grid.na-pictures{gap:12px}
      #nyfa-albums-v2 .na-message{padding:38px 12px;text-align:center;color:#3e6369;background:#fff;border-radius:12px}
      #nyfa-album-modal-v2{position:fixed;inset:0;z-index:8000;display:none;align-items:center;justify-content:center;background:#04151af7;padding:58px 60px;box-sizing:border-box}
      #nyfa-album-modal-v2.na-open{display:flex}
      #nyfa-album-modal-v2 img{display:block;width:auto;height:auto;max-width:100%;max-height:calc(100vh - 116px);max-height:calc(100dvh - 116px);object-fit:contain;touch-action:pan-y pinch-zoom}
      #nyfa-album-modal-v2 .na-modal-btn{position:absolute;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;padding:0;background:transparent;color:#fff;cursor:pointer}
      #nyfa-album-modal-v2 .na-modal-btn:hover{background:#ffffff24}
      #nyfa-album-modal-v2 svg{width:25px;height:25px}
      #nyfa-album-modal-v2 .na-close{right:13px;top:9px}
      #nyfa-album-modal-v2 .na-prev{left:8px;top:50%;transform:translateY(-50%)}
      #nyfa-album-modal-v2 .na-next{right:8px;top:50%;transform:translateY(-50%)}
      #nyfa-album-modal-v2 .na-modal-caption{position:absolute;bottom:18px;left:15px;right:15px;color:#fff;text-align:center;font-size:14px}
      @media(hover:hover){
        #nyfa-albums-v2 .na-card:hover .na-image img{transform:scale(1.035)}
        #nyfa-albums-v2 .na-card:hover .na-caption strong{color:#06796c}
      }
      @container(max-width:1060px){#nyfa-albums-v2 .na-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @container(max-width:740px){
        #nyfa-albums-v2 .na-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}
        #nyfa-albums-v2 .na-toolbar{gap:10px;padding:4px 0 16px}
        #nyfa-albums-v2 .na-title{font-size:32px}
        #nyfa-albums-v2 .na-caption{padding-top:8px}
        #nyfa-albums-v2 .na-caption strong{font-size:15px}
        #nyfa-albums-v2 .na-description,#nyfa-albums-v2 .na-caption span{font-size:13px}
        #nyfa-albums-v2 .na-actions{gap:3px}
        #nyfa-albums-v2 .na-action{padding:0 7px;font-size:13px}
        #nyfa-albums-v2 #na-refresh{width:42px}
        #nyfa-albums-v2 #na-refresh span{display:none}
      }
      @container(max-width:520px){
        #nyfa-albums-v2 .na-caption{flex-direction:column;gap:2px;align-items:flex-start}
        #nyfa-albums-v2 .na-image{border-radius:9px}
        #nyfa-albums-v2 .na-grid.na-pictures{gap:9px}
      }
      @media(max-width:650px){
        #nyfa-album-modal-v2{padding:58px 0 68px}
        #nyfa-album-modal-v2 .na-prev,#nyfa-album-modal-v2 .na-next{top:auto;bottom:8px;transform:none;z-index:1}
        #nyfa-album-modal-v2 .na-modal-caption{left:56px;right:56px;bottom:20px;font-size:13px}
      }
      @media(prefers-reduced-motion:reduce){#nyfa-albums-v2 .na-image img{transition:none}}
    `;
    document.head.appendChild(css);

    var ui = document.createElement('div');
    ui.id = 'nyfa-albums-v2';
    section.setAttribute('aria-labelledby','na-heading');
    function symbol(path) {
      return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
    }
    ui.innerHTML = '<div class="na-toolbar">' +
      '<div><h2 id="na-heading" tabindex="-1" class="na-title">Photo gallery</h2>' +
      '<div id="na-subtitle" aria-live="polite" class="na-description"></div></div>' +
      '<div class="na-actions"><label class="ui-search" id="na-finder">'+ProgrammeUI.icon('search')+'<input class="input" type="search" placeholder="Find a district" id="na-search" aria-label="Find a district"></label>' +
      '<button id="na-back" class="na-action" type="button" hidden>' +
      symbol('M20 12H4m7-7-7 7 7 7') + 'All districts</button>' +
      '<button id="na-refresh" type="button" class="na-action" aria-label="Refresh gallery" title="Refresh gallery">' +
      symbol('M20 5v6h-6m6 0A8 8 0 1 0 18 17') + '<span>Refresh</span></button></div></div>' +
      '<div id="na-grid" class="na-grid"></div><div id="na-message" role="status" class="na-message">Loading district albums…</div>';
    section.appendChild(ui);
    section.classList.add('nyfa-albums-enabled');

    var modal = document.createElement('div');
    modal.id = 'nyfa-album-modal-v2';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'First aid training photograph');
    modal.innerHTML = `
      <button type="button" id="na-close" class="na-modal-btn na-close" aria-label="Close photograph">${symbol("M6 6l12 12M6 18 18 6")}</button>
      <button type="button" id="na-prev" class="na-modal-btn na-prev" aria-label="Previous photograph">${symbol("M15 4l-8 8 8 8")}</button>
      <img id="na-large" alt="Training programme photograph">
      <button type="button" id="na-next" class="na-modal-btn na-next" aria-label="Next photograph">${symbol("M9 4l8 8-8 8")}</button>
      <div id="na-modal-caption" class="na-modal-caption" aria-live="polite"></div>
    `;
    document.body.appendChild(modal);

    function el(id) { return document.getElementById(id); }
    var pictures = [], districts = [], currentKey = '', active = [], selected = 0;
    var loadedAt = 0, loading = false, lockedScroll = '', opener = null;
    var REFRESH_AFTER = 2 * 60 * 1000;

    function districtKey(name) {
      var key = String(name || 'Other').trim().replace(/\s+/g,' ').toLowerCase();
      // Common alternate English spelling; do not merge unrelated districts.
      if (key === 'rathnapura') key = 'ratnapura';
      return key || 'other';
    }
    function group() {
      var groups = new Map();
      pictures.forEach(function(p) {
        if (!p || !p.id) return;
        var label = String(p.district || 'Other').trim() || 'Other';
        var key = districtKey(label);
        if (!groups.has(key)) groups.set(key, {key:key,label:label,photos:[]});
        groups.get(key).photos.push(p);
      });
      districts = Array.from(groups.values()).sort(function(a,b){return a.label.localeCompare(b.label);});
      districts.forEach(function(d){
        d.photos.sort(function(a,b){return (b.takenOn||b.addedOn||'').localeCompare(a.takenOn||a.addedOn||'')});
      });
    }
    function message(text) {
      el('na-grid').replaceChildren();
      el('na-message').textContent = text;
      el('na-message').hidden = false;
    }
    function photoDate(photo) {
      var day=photo.takenOn||photo.addedOn||'';
      if(!/^\d{4}-\d\d-\d\d$/.test(day))return '';
      var parsed=new Date(day+'T12:00:00');
      if(!Number.isFinite(parsed.valueOf()))return '';
      return (photo.takenOn?'Taken ':'Added ')+parsed.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    }
    function covers(photos) {
      // Prefer high-resolution landscapes nearest the tile ratio. Newer images win ties.
      function cost(p){
        var ratio=p.width/p.height;
        return !ratio?8:(ratio<=1?4:0)+(p.width<1024?1:0)+Math.abs(Math.log(ratio*0.75));
      }
      return photos.slice().sort(function(a,b){return cost(a)-cost(b)});
    }
    function updateCaption(){
      var p=active[selected];
      el('na-modal-caption').textContent=[p.district,photoDate(p),'Photo '+(selected+1)+' of '+active.length].filter(Boolean).join(' · ');
    }
    function imgFor(photo, alternatives) {
      var img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = '';
      img.src = photo.thumb || photo.full || '';
      img.addEventListener('error', function() {
        if(alternatives && alternatives.length) {
          photo=alternatives.shift();img.src=photo.thumb||photo.full;return;
        }
        if (img.dataset.fallbackDone) return;
        img.dataset.fallbackDone = '1';
        if (window.google && google.script && google.script.run) {
          google.script.run.withSuccessHandler(function(source) {
            if(source) img.src = source;
          }).withFailureHandler(function() {}).nyfaGalleryThumbnail(photo.id);
        }
      });
      return img;
    }
    function caption(card, name, summary) {
      var foot = document.createElement('div');
      foot.className = 'na-caption';
      var title = document.createElement('strong'); title.textContent = name;
      var sub = document.createElement('span'); sub.textContent = summary;
      foot.append(title, sub); card.appendChild(foot);
    }
    function addTile(photo, name, count, onClick, alternatives) {
      var card = document.createElement('button');
      card.type='button'; card.className='na-card';
      var album = count != null;
      var summary = album ? (count + (count===1 ? ' photo' : ' photos')) : '';
      card.setAttribute('aria-label', album ? 'Open ' + name + ' album, ' + summary : ['View '+name,photoDate(photo)].filter(Boolean).join(', '));
      var frame = document.createElement('div');
      frame.className='na-image';
      frame.appendChild(imgFor(photo,alternatives));
      card.appendChild(frame);
      if (album) caption(card,name,summary);
      else if(photoDate(photo)){
        var time=document.createElement('time');
        time.className='na-date';time.dateTime=photo.takenOn||photo.addedOn;
        time.textContent=photoDate(photo);card.appendChild(time);
      }
      card.addEventListener('click',onClick);
      el('na-grid').appendChild(card);
    }
    function render() {
      var grid=el('na-grid');
      grid.replaceChildren();
      el('na-message').hidden=true;
      var district=districts.find(function(d){return d.key===currentKey;});
      currentKey=district?district.key:'';
      el('na-back').hidden=!district;
      grid.classList.toggle('na-pictures',!!district);
      el('na-heading').textContent=district?district.label:'Photo gallery';
      active=district?district.photos:[];
      el('na-finder').hidden=!!district;
      var term=el('na-search').value.toLowerCase().replace(/\s+/g,'');
      var found=districts.filter(function(d){return d.key.replace(/\s+/g,'').includes(term)});
      var total=district?active.length:found.reduce(function(sum,d){return sum+d.photos.length},0);
      el('na-subtitle').textContent=(district?'':found.length+(found.length===1?' district · ':' districts · ')) +
        total+(total===1?' photograph':' photographs');
      if(!pictures.length){message('No photographs have been published yet.');return;}
      if(!district) {
        if(!found.length){message('No districts match your search. Clear the search to see all albums.');return;}
        found.forEach(function(d){
          var options=covers(d.photos);
          addTile(options.shift(),d.label,d.photos.length,function(){
            currentKey=d.key;render();el('na-heading').focus({preventScroll:true});el('na-heading').scrollIntoView({block:'nearest'});
          },options);
          grid.lastElementChild.dataset.districtKey=d.key;
        });
        return;
      }
      active.forEach(function(p,i){
        addTile(p,district.label+' photo '+(i+1),null,function(event){
          selected=i;opener=event.currentTarget;openModal();
        });
      });
    }
    function load(force) {
      if (loading) return;
      if (!force && loadedAt && (Date.now()-loadedAt)<REFRESH_AFTER) { render(); return; }
      loading = true;
      message('Loading district photo albums…');
      if (!(window.google && google.script && google.script.run)) {
        loading = false;
        message('The photo gallery is temporarily unavailable. Please try again later.');
        return;
      }
      google.script.run.withSuccessHandler(function(data){
        loading = false;
        pictures = Array.isArray(data && data.photos) ? data.photos.filter(function(p){return p && p.id;}) : [];
        loadedAt = Date.now(); group(); render();
      }).withFailureHandler(function(err){
        loading = false;
        message('Unable to load gallery: '+String(err && err.message || err));
      }).nyfaGalleryList(true);
    }
    function openModal() {
      if (!active.length) return;
      var p = active[selected];
      el('na-prev').hidden=el('na-next').hidden=active.length<2;
      el('na-large').dataset.fallbackDone = '';
      el('na-large').src = p.full || p.thumb || '';
      el('na-large').alt = 'First aid training photograph from ' + (p.district || 'Sri Lanka');
      updateCaption();
      lockedScroll = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      modal.classList.add('na-open');
      el('na-close').focus();
    }
    function closeModal() {
      modal.classList.remove('na-open');
      el('na-large').removeAttribute('src');
      document.body.style.overflow = lockedScroll;
      if(opener && opener.isConnected) opener.focus({preventScroll:true});
    }
    function move(delta) {
      if (active.length < 2) return;
      selected = (selected + delta + active.length) % active.length;
      el('na-large').dataset.fallbackDone = '';
      el('na-large').src = active[selected].full || active[selected].thumb || '';
      updateCaption();
    }
    el('na-search').addEventListener('input',function(){if(!loading)render()});
    el('na-back').addEventListener('click', function(){
      var previous=currentKey;
      currentKey='';render();
      var cover=Array.from(el('na-grid').children).find(function(card){return card.dataset.districtKey===previous});
      if(cover)cover.focus();
    });
    el('na-refresh').addEventListener('click', function(){ load(true); });
    el('na-large').addEventListener('error', function(){
      if (this.dataset.fallbackDone || !active[selected]) return;
      this.dataset.fallbackDone = '1';
      var target = this;
      var photoId = active[selected].id;
      if (window.google && google.script && google.script.run) {
        google.script.run.withSuccessHandler(function(source) {
          if (source && modal.classList.contains('na-open') && active[selected] && active[selected].id === photoId) target.src = source;
        }).withFailureHandler(function() {}).nyfaGalleryThumbnail(photoId);
      }
    });
    el('na-close').addEventListener('click', closeModal);
    el('na-prev').addEventListener('click', function(){ move(-1); });
    el('na-next').addEventListener('click', function(){ move(1); });
    modal.addEventListener('click', function(e){ if(e.target === modal && Date.now()-lastSwipe>400) closeModal(); });
    document.addEventListener('keydown', function(e){
      if (!modal.classList.contains('na-open')) return;
      if(e.key==='Tab'){
        var buttons=Array.from(modal.querySelectorAll('button:not([hidden])'));
        var index=buttons.indexOf(document.activeElement);
        e.preventDefault();
        buttons[(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
      }
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    });

    // Swipes work on the photograph and margins, without taking over pinch zoom.
    var swipe, lastSwipe=0;
    modal.addEventListener('touchstart',function(e){
      swipe=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null;
    },{passive:true});
    modal.addEventListener('touchcancel',function(){swipe=null},{passive:true});
    modal.addEventListener('touchend',function(e){
      var origin=swipe;swipe=null;
      if(!origin || !e.changedTouches.length || e.touches.length || active.length<2)return;
      if(window.visualViewport && window.visualViewport.scale>1.05)return;
      var dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY;
      if(Math.abs(dx)>40 && Math.abs(dx)>1.5*Math.abs(dy)){
        move(dx<0?1:-1);lastSwipe=Date.now();
      }
    },{passive:true});

    // Works with the existing sidebar, mobile navigation, and delayed gallery insertion.
    document.addEventListener('click', function(e){
      var target = e.target && e.target.closest ? e.target.closest('[data-section="gallery"], [data-jump="gallery"]') : null;
      if (target) load(false);
    });
    if (section.classList.contains('active')) load(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
