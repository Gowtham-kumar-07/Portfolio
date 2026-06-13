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
    sec.videos.forEach(function(v) {

      if (sec.videos.length === 0) {
       html +=
       '<div class="work-empty">' +
       'No videos yet' +
       '</div>';
      }
   
      var grad = nextGrad();
      var inner = v.url ? Embed.html(v.url) : placeholder(grad);
      html += '<div class="work-card fade-in">'+
        '<div class="card-video">'+inner+'</div>'+
        '<div class="card-footer">'+
          '<div class="work-title">'+v.title+'</div>'+
          (v.views ? '<div class="work-views">&#8593; '+v.views+' views</div>' : '')+
        '</div>'+
      '</div>';
    });
    html += '</div></div></section>';
  });
  wrap.innerHTML = html;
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
});
function closeDrawer(){ document.getElementById('nav-drawer').classList.remove('open'); }
