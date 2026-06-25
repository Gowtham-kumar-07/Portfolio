/* main.js — public site renderer (read-only) */
var gradients = [
  'linear-gradient(150deg,#1c1c3a,#0d0d1f)',
  'linear-gradient(150deg,#1a1226,#0d0d1f)',
  'linear-gradient(150deg,#0f1a2e,#0a0a14)',
  'linear-gradient(150deg,#1f1a0f,#0f0d0a)',
  'linear-gradient(150deg,#0f1f1a,#0a0f0e)',
  'linear-gradient(150deg,#1f0f12,#0f0a0b)'
];
var gradIdx = 0;
function nextGrad() { return gradients[(gradIdx++) % gradients.length]; }

function placeholder(grad) {
  return '<div class="card-ph" style="background:'+grad+'">'+
    '<div class="ph-ring"><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg></div>'+
    '<span class="ph-txt">Coming soon</span></div>';
}

var PLAY_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>';

function cardInner(v, grad) {
  if (!v.url) return placeholder(grad);
  var t = Embed.thumb(v.url);
  if (!t) return placeholder(grad);

  var media;
  if (t.type === 'img') {
    media = '<img class="card-thumb" src="'+t.src+'" alt="" loading="lazy"'+
      ' onerror="this.onerror=null;this.src=\''+t.fallback+'\'">';
  } else if (t.type === 'video') {
    media = '<video class="card-thumb" src="'+t.src+'" preload="auto" muted playsinline></video>';
  } else {
    /* Vimeo: show gradient placeholder; thumbnail fetched async after render */
    media = '<div class="card-ph" style="background:'+grad+'" data-vimeo="'+t.id+'"></div>';
  }

  return media + '<div class="card-play-overlay"><div class="play-icon">'+PLAY_SVG+'</div></div>';
}

function openVideoModal(url) {
  var modal = document.getElementById('video-modal');
  if (!modal) return;
  modal.querySelector('.modal-player').innerHTML = Embed.html(url);
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeVideoModal() {
  var modal = document.getElementById('video-modal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.querySelector('.modal-player').innerHTML = '';
  document.body.style.overflow = '';
}

/* ── about section ── */
async function renderAbout() {
  var results = await Promise.all([
    supabaseClient.from('about_section').select('*').limit(1).maybeSingle(),
    supabaseClient.from('tools').select('*').eq('is_active', true).order('display_order', { ascending: true })
  ]);
  var aboutRes = results[0];
  var toolsRes = results[1];

  if (!aboutRes.error && aboutRes.data) {
    var d = aboutRes.data;
    var el;
    function set(id, val) { if (val && (el = document.getElementById(id))) el.textContent = val; }
    set('about-badge',      d.badge);
    if (d.heading && (el = document.getElementById('about-heading'))) el.innerHTML = d.heading;
    set('about-desc-1',     d.description_1);
    set('about-desc-2',     d.description_2);
    set('about-stat1-num',  d.stat1_num);   set('about-stat1-label', d.stat1_label);
    set('about-stat2-num',  d.stat2_num);   set('about-stat2-label', d.stat2_label);
    set('about-stat3-num',  d.stat3_num);   set('about-stat3-label', d.stat3_label);
    set('about-stat4-num',  d.stat4_num);   set('about-stat4-label', d.stat4_label);
    if (d.image_url) {
      var img = document.getElementById('about-portrait-img');
      var ph  = document.getElementById('about-portrait-ph');
      if (img) { img.src = d.image_url; img.style.display = 'block'; }
      if (ph)  ph.style.display = 'none';
    }
  }

  if (!toolsRes.error && toolsRes.data && toolsRes.data.length) {
    var pills = document.getElementById('about-tools-pills');
    if (pills) {
      pills.innerHTML = toolsRes.data.map(function(t){
        return '<span class="stack-pill">'+escHtmlT(t.name)+'</span>';
      }).join('');
    }
  }
}

/* ── testimonials carousel ── */
function escHtmlT(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function starsHTML(n) {
  n = Math.min(5, Math.max(1, parseInt(n)||5));
  var s=''; for(var i=0;i<5;i++) s += i<n ? '★' : '☆';
  return s;
}

function renderTestiCard(t) {
  var initials = (t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]||''; }).join('').slice(0,2).toUpperCase();
  var avatarHTML = t.avatar_url
    ? '<img class="testi-avatar" src="'+escHtmlT(t.avatar_url)+'" alt="" loading="lazy">'
    : '<div class="testi-avatar">'+initials+'</div>';
  var parts=[];
  if(t.role) parts.push(escHtmlT(t.role));
  if(t.platform) parts.push(escHtmlT(t.platform));
  if(t.followers) parts.push(escHtmlT(t.followers)+' followers');
  return '<div class="testi-card">'+
    '<div class="testi-stars" aria-label="'+escHtmlT(t.rating)+' stars">'+starsHTML(t.rating)+'</div>'+
    '<p class="testi-quote">&#8220;'+escHtmlT(t.review)+'&#8221;</p>'+
    '<div class="testi-author">'+avatarHTML+
      '<div>'+
        '<div class="testi-name">'+escHtmlT(t.name)+'</div>'+
        '<div class="testi-role">'+parts.join(' &middot; ')+'</div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

function initTestiCarousel(testimonials) {
  if (!testimonials || !testimonials.length) return;
  var container = document.getElementById('testi-container');
  var dotsEl    = document.getElementById('testi-dots');
  var viewportEl= document.getElementById('testi-viewport');
  if (!container || !viewportEl) return;

  container.innerHTML = testimonials.map(function(t){
    return '<div class="testi-slide">'+renderTestiCard(t)+'</div>';
  }).join('');

  if (typeof EmblaCarousel === 'undefined') return;

  var embla = EmblaCarousel(viewportEl, {
    loop: true,
    align: 'start',
    slidesToScroll: 1,
    dragFree: false,
  });

  /* ── Dots (mobile) ── */
  var dots = [];
  if (dotsEl) {
    testimonials.forEach(function(_, i) {
      var btn = document.createElement('button');
      btn.className = 'testi-dot';
      btn.setAttribute('aria-label', 'Slide '+(i+1));
      btn.addEventListener('click', function(){ embla.scrollTo(i); });
      dotsEl.appendChild(btn);
      dots.push(btn);
    });
    function syncDots() {
      var idx = embla.selectedScrollSnap();
      dots.forEach(function(d,i){ d.classList.toggle('is-active', i===idx); });
    }
    syncDots();
    embla.on('select', syncDots);
  }

  /* ── Autoplay: 4 s, pause on hover / drag ── */
  var timer;
  function startAuto() { timer = setInterval(function(){ embla.scrollNext(); }, 4000); }
  function stopAuto()  { clearInterval(timer); }

  viewportEl.addEventListener('mouseenter', stopAuto);
  viewportEl.addEventListener('mouseleave', startAuto);
  embla.on('pointerDown', stopAuto);
  embla.on('pointerUp',   function(){ setTimeout(startAuto, 600); });

  startAuto();
}

function renderSections(data) {
  gradIdx = 0;
  var wrap = document.getElementById('sections-wrap');
  if (!wrap) return;
  var html = '';
  data.sections.forEach(function(sec) {
    html += '<section class="work-section" id="sec-'+sec.id+'">'+
      '<div class="wrap">'+
        '<div class="section-header fade-in">'+
          '<div class="section-eyebrow">Portfolio</div>'+
          '<h2 class="section-title">'+sec.label+'</h2>'+
        '</div>'+
        '<div class="work-grid">';
    if (sec.videos.length === 0) {
      html += '<div class="work-empty">No videos yet</div>';
    }
    sec.videos.forEach(function(v) {
      var grad = nextGrad();
      html += '<div class="work-card fade-in"'+(v.url ? ' data-url="'+v.url+'"' : '')+'>'+
        '<div class="card-video">'+cardInner(v, grad)+'</div>'+
        '<div class="card-footer">'+
          '<div class="work-title">'+v.title+'</div>'+
          (v.views ? '<div class="work-views">&#8593; '+v.views+' views</div>' : '')+
        '</div>'+
      '</div>';
    });
    html += '</div></div></section>';
  });
  wrap.innerHTML = html;

  // Card click: modal on mobile, inline embed on desktop
  wrap.querySelectorAll('.work-card[data-url]').forEach(function(card) {
    card.addEventListener('click', function() {
      var url = card.getAttribute('data-url');
      if (!url) return;
      if (window.innerWidth <= 768) {
        openVideoModal(url);
      } else {
        var videoDiv = card.querySelector('.card-video');
        if (!videoDiv.querySelector('iframe,video')) {
          videoDiv.innerHTML = Embed.html(url);
        }
      }
    });
  });

  /* Fetch Vimeo thumbnails asynchronously and swap in */
  wrap.querySelectorAll('[data-vimeo]').forEach(function(ph) {
    var id = ph.getAttribute('data-vimeo');
    fetch('https://vimeo.com/api/oembed.json?url='+encodeURIComponent('https://vimeo.com/'+id))
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (!d.thumbnail_url) return;
        var img = document.createElement('img');
        img.className = 'card-thumb';
        img.alt = '';
        img.src = d.thumbnail_url;
        ph.parentNode.insertBefore(img, ph);
        ph.remove();
      })
      .catch(function(){});
  });

  document.querySelectorAll('.fade-in:not(.visible)').forEach(function(el){ io.observe(el); });

  // rebuild nav work link
  var navWork = document.getElementById('nav-work-link');
  if (navWork && data.sections.length > 0) {
    navWork.href = '#sec-'+data.sections[0].id;
  }
}

function renderHero(data) {
  var shell = document.getElementById('hero-shell');
  if (!shell) return;
  if (data.hero && Embed.valid(data.hero)) {
    shell.innerHTML = Embed.html(data.hero);
  }
}

function renderCalendly(data) {
  var url = data.calendly || 'https://calendly.com';
  document.querySelectorAll('.calendly-link').forEach(function(el){
    el.href = url;
    el.target = '_blank';
    el.rel = 'noopener';
  });
}

/*
function render() {
  var data = Store.load();
  renderHero(data);
  renderSections(data);
  renderCalendly(data);
}*/

//NEW UPLAOD COMMENT SUPABASE
async function render() {

  const sectionResult =
    await supabaseClient
      .from('portfolio_sections')
      .select('*');

  const videoResult =
    await supabaseClient
      .from('portfolio_videos')
      .select('*');

  const settingsResult =
  await supabaseClient
    .from('portfolio_settings')
    .select('*');

  if (sectionResult.error) {
    console.error(sectionResult.error);
    return;
  }

  if (videoResult.error) {
    console.error(videoResult.error);
    return;
  }

  const data = {
    hero: '',
    calendly: '',
    sections: []
  };

  sectionResult.data.forEach(function(sec) {

    data.sections.push({
      id: sec.id,
      label: sec.name,
      videos: []
    });

  });

  videoResult.data.forEach(function(video) {

    var sec =
      data.sections.find(function(s) {
        return s.label === video.section;
      });

    if (!sec) return;

    sec.videos.push({
      id: video.id,
      title: video.title,
      views: video.views,
      url: video.video_url
    });

  });

  settingsResult.data.forEach(function(setting){

  if(setting.key === 'hero_video'){
    data.hero = setting.value || '';
  }

  if(setting.key === 'calendly_url'){
    data.calendly = setting.value || '';
  }

});

  renderHero(data);
  renderSections(data);
  renderCalendly(data);
  renderAbout().catch(function(){}); /* fire-and-forget; graceful if tables missing */

  /* ── Testimonials ── */
  var testiResult = await supabaseClient
    .from('testimonials')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  var testiSection = document.getElementById('testimonials');
  if (!testiResult.error && testiResult.data && testiResult.data.length) {
    initTestiCarousel(testiResult.data);
  } else if (testiSection) {
    /* Table missing or no active testimonials — hide section cleanly */
    testiSection.style.display = 'none';
  }
}

/*
// Live update if admin is open in another tab
window.addEventListener('storage', function(e) {
  if (e.key === 'reel_portfolio_v1') render();
});
window.addEventListener('portfolioUpdate', function() { render(); });*/

// Intersection observer
var io = new IntersectionObserver(function(entries) {
  entries.forEach(function(e){ if(e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });

document.addEventListener('DOMContentLoaded', function() {
  render();
  document.querySelectorAll('.fade-in').forEach(function(el){ io.observe(el); });

  // mobile nav
  var ham = document.getElementById('hamburger');
  var drawer = document.getElementById('nav-drawer');
  if (ham) ham.addEventListener('click', function(){ drawer.classList.toggle('open'); });

  // video modal
  var modal = document.getElementById('video-modal');
  if (modal) {
    modal.addEventListener('click', function(e){ if (e.target === modal) closeVideoModal(); });
    var closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeVideoModal);
  }
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeVideoModal(); });
});
function closeDrawer(){ document.getElementById('nav-drawer').classList.remove('open'); }
