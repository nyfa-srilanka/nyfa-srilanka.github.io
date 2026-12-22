/* National Youth First Aid: homepage training slideshow.
   Reads only the existing approved gallery feed; changes no reporting data. */
(function () {
  'use strict';
  function boot() {
    var cards = document.querySelector('#sec-overview .grid5.home-kpis');
    if (!cards || document.getElementById('nyfa-photo-banner')) return;
    var css = document.createElement('style');
    css.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400&display=swap');
      #nyfa-photo-banner[hidden]{display:none!important}
      #nyfa-photo-banner{container-type:inline-size;margin:0 0 20px}
      #nyfa-photo-banner .npb-stage{
        position:relative;isolation:isolate;overflow:hidden;width:100%;aspect-ratio:4/3;background:#102f34
      }
      /* Use a soft extension only in the spare space when a photo has a different shape. */
      #nyfa-photo-banner .npb-backdrop{
        position:absolute;inset:-40px;z-index:-1;background:center/cover no-repeat;
        filter:blur(32px);opacity:.58;transition:background-image .85s ease
      }
      #nyfa-photo-banner .npb-photo{
        position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;
        opacity:0;transition:opacity .85s ease
      }
      #nyfa-photo-banner .npb-photo.active{opacity:1}
      #nyfa-photo-banner .npb-stage::after{
        content:"";position:absolute;inset:0;pointer-events:none;
        background:linear-gradient(to top,rgba(3,19,25,.68),rgba(3,19,25,.42) 16%,transparent 40%)
      }
      #nyfa-photo-banner .npb-caption{
        position:absolute;z-index:1;bottom:5.5%;left:0;width:100%;color:#fff;text-align:center;
        text-shadow:0 2px 16px #00151c44;pointer-events:none
      }
      #nyfa-photo-banner .npb-district{
        display:block;margin-top:1.05cqw;text-transform:uppercase;letter-spacing:.26em;
        font:600 clamp(10px,1.18cqw,17px)/1.3 'DM Sans','Segoe UI',sans-serif
      }
      #nyfa-photo-banner .npb-title{
        font:400 8.8cqw/1.05 'Josefin Sans','Century Gothic','Avenir Next',Manrope,sans-serif;
        color:#fff;letter-spacing:normal;text-align:center;margin:0
      }
      @media(prefers-reduced-motion:reduce){
        #nyfa-photo-banner .npb-photo,#nyfa-photo-banner .npb-backdrop{transition:none}
      }
    `;
    document.head.appendChild(css);
    var section = document.createElement('section');
    section.id = 'nyfa-photo-banner'; section.hidden = true;
    section.setAttribute('aria-label','First aid training photographs');
    section.innerHTML = '<div class="npb-stage">' +
      '<div class="npb-backdrop" aria-hidden="true"></div>' +
      '<img class="npb-photo" alt=""><img class="npb-photo" alt="">' +
      '<div class="npb-caption"><h3 class="npb-title">Training in Action</h3><span class="npb-district"></span></div>' +
    '</div>';
    cards.insertAdjacentElement('afterend', section);

    var pics = [], index = -1, layer = -1, seq = 0, timer;
    var img = section.querySelectorAll('.npb-photo');
    var backdrop = section.querySelector('.npb-backdrop');
    var label = section.querySelector('.npb-district');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    function pause() { clearTimeout(timer); }
    function schedule() {
      pause();
      if (!reduced && !document.hidden && pics.length > 1) {
        timer = setTimeout(function(){ show(index + 1); }, 5500);
      }
    }
    function show(n) {
      if (!pics.length) return;
      pause();
      n = (n + pics.length) % pics.length;
      var p = pics[n], next = layer === 0 ? 1 : 0, ticket = ++seq;
      var urls = [p.full, p.thumb].filter(Boolean);
      function loaded(url) {
        if (ticket !== seq) return;
        backdrop.style.backgroundImage = 'url("' + url + '")';
        img[next].src = url;
        img[next].alt = 'First aid training in ' + (p.district || 'Sri Lanka');
        img[next].removeAttribute('aria-hidden');
        img[next].classList.add('active');
        if (layer !== -1) {
          img[layer].classList.remove('active');
          img[layer].setAttribute('aria-hidden','true');
        }
        layer = next; index = n;
        label.textContent = p.district || 'Sri Lanka';
        section.hidden = false;
        schedule();
      }
      function tryImage(i) {
        if (ticket !== seq) return;
        if (i === urls.length) {
          if (p.id && window.google && google.script && google.script.run) {
            google.script.run.withSuccessHandler(function(uri) {
              if (!uri || ticket !== seq) return;
              var test = new Image(); test.onload = function(){ loaded(uri); }; test.src = uri;
            }).withFailureHandler(function(){}).nyfaGalleryThumbnail(p.id);
          }
          return;
        }
        var test = new Image();
        test.onload = function(){ loaded(test.src); };
        test.onerror = function(){ tryImage(i + 1); };
        test.src = urls[i];
      }
      tryImage(0);
    }
    document.addEventListener('visibilitychange',function(){ if(document.hidden)pause();else if(index>=0)schedule(); });
    // Same publication-approved photo API as the District Photo Gallery.
    if (window.google && google.script && google.script.run) {
      google.script.run.withSuccessHandler(function(response){
        var items = Array.isArray(response && response.photos) ? response.photos : [];
        // Alternate districts, so a large album doesn't dominate the banner.
        var districts = new Map(), seen = new Set();
        items.slice().reverse().forEach(function(p){
          if (!p || !p.id || (!p.full && !p.thumb) || seen.has(String(p.id))) return;
          seen.add(String(p.id));
          var key = String(p.district || 'Sri Lanka').trim().toLowerCase();
          if (key === 'rathnapura') key = 'ratnapura';
          if (!districts.has(key)) districts.set(key, []);
          districts.get(key).push(p);
        });
        var pools = Array.from(districts.values());
        while (pics.length < 10 && pools.some(function(a){return a.length>0;})) {
          pools.forEach(function(a){if (a.length && pics.length < 10)pics.push(a.shift());});
        }
        if (pics.length) show(0);
      }).withFailureHandler(function(){ /* Gallery outage shouldn't impact the dashboard. */ }).nyfaGalleryList(true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
