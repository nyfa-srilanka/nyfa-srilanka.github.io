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
        #nyfa-photo-banner .npb-photo{transition:none}
      }
    `;
    document.head.appendChild(css);
    var section = document.createElement('section');
    section.id = 'nyfa-photo-banner'; section.hidden = true;
    section.setAttribute('aria-label','First aid training photographs');
    section.innerHTML = '<div class="npb-stage">' +
      '<img class="npb-photo" alt=""><img class="npb-photo" alt="">' +
      '<div class="npb-caption"><h3 class="npb-title">Training in Action</h3><span class="npb-district"></span></div>' +
    '</div>';
    cards.insertAdjacentElement('afterend', section);

    var photos = new Map(), played = new Set();
    var current = null, layer = -1, loading = false, timer;
    var images = section.querySelectorAll('.npb-photo');
    var label = section.querySelector('.npb-district');
    var reduced = window.matchMedia('(prefers-reduced-motion:reduce)');

    function schedule() {
      clearTimeout(timer);
      if (!reduced.matches && !document.hidden && current && !loading && photos.size > 1) {
        timer = setTimeout(showNext, 5500);
      }
    }

    // Draw without replacement. A new cycle starts only after all eligible photos
    // have had a turn, even when fresh uploads arrive halfway through it.
    function drawPhoto() {
      if (played.size === photos.size) played.clear();
      var queue = Array.from(photos.values()).filter(function(p){ return !played.has(p.full); });
      var choices = queue.filter(function(p){ return !current || p.district !== current.district; });
      if (!choices.length) choices = queue.filter(function(p){ return !current || p.full !== current.full; });
      if (!choices.length) return null;

      // If a district has over half the remaining photos, use it now when possible
      // so there are still enough other districts to alternate with it later.
      var counts = new Map();
      var dominant = choices.find(function(p){
        var count = (counts.get(p.district) || 0) + 1;
        counts.set(p.district, count);
        return count > queue.length / 2;
      });
      if (dominant) choices = choices.filter(function(p){ return p.district === dominant.district; });
      return choices[Math.floor(Math.random() * choices.length)];
    }

    function showNext() {
      if (loading) return;
      var photo = drawPhoto();
      if (!photo) return;
      var next = layer === 0 ? 1 : 0;
      var image = images[next];
      loading = true;
      image.setAttribute('aria-hidden', 'true');
      // Leave the previous slide in place until a full-size replacement is ready.
      function finish() {
        clearTimeout(timer);
        image.onload = image.onerror = null;
        loading = false;
      }
      function skip() {
        finish();
        photos.delete(photo.full);
        image.removeAttribute('src');
        showNext();
      }
      image.onerror = skip;
      image.onload = function(){
        if (!photos.has(photo.full) || image.naturalWidth < 1024 ||
            image.naturalWidth * 3 !== image.naturalHeight * 4) {
          skip();
          return;
        }
        finish();
        photo = photos.get(photo.full);
        image.alt = photo.alt || ('First aid training in ' + photo.district);
        image.removeAttribute('aria-hidden');
        image.classList.add('active');
        if (layer !== -1) {
          images[layer].classList.remove('active');
          images[layer].setAttribute('aria-hidden','true');
        }
        label.textContent = photo.district;
        section.hidden = false;
        layer = next;
        current = photo;
        played.add(photo.full);
          document.dispatchEvent(new CustomEvent('nyfa:highlight',{detail:{url:photo.full,district:photo.district,alt:image.alt}}));
          schedule();
      };
      timer = setTimeout(skip, 12000);
      image.src = photo.full;
    }

    function reschedule() { if (!loading) schedule(); }
    document.addEventListener('visibilitychange', reschedule);
    if (reduced.addEventListener) reduced.addEventListener('change', reschedule);

    // Keep the current cycle across publications and drop removed versions
    // even when the dashboard stays open all day.
    function updatePhotos(response) {
      var next = new Map();
      if (response && Array.isArray(response.photos) && Array.isArray(response.homepage)) {
        var approved = new Map(response.photos.map(function(p){ return [p.id, p]; }));
        response.homepage.forEach(function(pick){
          var p = pick && approved.get(pick.id);
          if (!p || !p.full) return;
          next.set(p.full, {district:p.district, full:p.full, alt:pick.alt});
        });
      }
      photos = next;
      played.forEach(function(url){ if (!photos.has(url)) played.delete(url); });
      if (current && !photos.has(current.full)) {
        section.hidden = true;
        images[layer].classList.remove('active');
        images[layer].setAttribute('aria-hidden', 'true');
        images[layer].removeAttribute('src');
          current = null;
          document.dispatchEvent(new CustomEvent('nyfa:highlight',{detail:null}));
      }
      if (loading) return; // onload checks membership again.
      if (current) schedule();
      else {
        clearTimeout(timer);
        showNext();
      }
    }

    if (window.google && google.script && google.script.run) {
      var refreshMs = 5 * 60 * 1000;
      var checkedAt;
      function refresh() {
        checkedAt = Date.now();
        google.script.run.withSuccessHandler(updatePhotos)
          .withFailureHandler(function(){ updatePhotos(null); }).nyfaGalleryList(true);
      }
      refresh();
      setInterval(function(){ if (!document.hidden) refresh(); }, refreshMs);
      document.addEventListener('visibilitychange', function(){
        if (!document.hidden && Date.now() - checkedAt >= refreshMs) refresh();
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
