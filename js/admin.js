/* admin.js — owner-only admin panel logic */

var data = {};

/* ── helpers ── */
function toast(msg, ok) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (ok === false ? ' toast-err' : '');
  clearTimeout(t._tid);
  t._tid = setTimeout(function(){ t.className = 'toast'; }, 2800);
}

/* ── render admin panel ── */
function renderAdmin() {
  document.getElementById('hero-url').value = data.hero || '';
  document.getElementById('calendly-url').value = data.calendly || '';
  refreshHeroPreview();

  var list = document.getElementById('sections-list');
  list.innerHTML = '';
  data.sections.forEach(function(sec, si) {
    var secEl = document.createElement('div');
    secEl.className = 'a-section';
    secEl.id = 'asec-'+sec.id;
    secEl.innerHTML =
      '<div class="a-sec-header">'+
        '<div class="a-sec-left">'+
          '<span class="a-sec-drag" title="Drag to reorder">⠿</span>'+
          '<input class="a-sec-label" value="'+escHtml(sec.label)+'" onchange="renameSection(\''+sec.id+'\',this.value)" />'+
        '</div>'+
        '<div class="a-sec-actions">'+
          '<button class="a-icon-btn" title="Add video" onclick="addVideo(\''+sec.id+'\')">+ Add Video</button>'+
          '<button class="a-icon-btn a-danger" title="Delete section" onclick="deleteSection(\''+sec.id+'\')">Delete Section</button>'+
        '</div>'+
      '</div>'+
      '<div class="a-cards" id="cards-'+sec.id+'"></div>';
    list.appendChild(secEl);

    var cardsEl = document.getElementById('cards-'+sec.id);
    sec.videos.forEach(function(v, vi) {
      cardsEl.appendChild(makeVideoCard(sec.id, v, vi));
    });
  });
}

function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function makeVideoCard(secId, v, vi) {
  var grad = ['linear-gradient(150deg,#1c1c3a,#0d0d1f)','linear-gradient(150deg,#1a1226,#0d0d1f)','linear-gradient(150deg,#0f1a2e,#0a0a14)','linear-gradient(150deg,#1f1a0f,#0f0d0a)','linear-gradient(150deg,#0f1f1a,#0a0f0e)','linear-gradient(150deg,#1f0f12,#0f0a0b)'][vi % 6];
  var el = document.createElement('div');
  el.className = 'a-card';
  el.id = 'acard-'+v.id;

  var prevHTML = v.url && Embed.valid(v.url)
    ? Embed.html(v.url)
    : '<div class="a-ph" style="background:'+grad+'"><span>No video</span></div>';

  el.innerHTML =
    '<div class="a-video" id="aprev-'+v.id+'">'+prevHTML+'</div>'+
    '<div class="a-info">'+
      '<input class="a-field" placeholder="Title" value="'+escHtml(v.title)+'" onchange="updateField(\''+secId+'\',\''+v.id+'\',\'title\',this.value)" />'+
      '<input class="a-field a-field-sm" placeholder="Views (e.g. 1.2M)" value="'+escHtml(v.views||'')+'" onchange="updateField(\''+secId+'\',\''+v.id+'\',\'views\',this.value)" />'+
      '<div class="a-url-row">'+
        '<input class="a-field" id="url-'+v.id+'" placeholder="YouTube / Vimeo / .mp4 URL" value="'+escHtml(v.url||'')+'" onchange="updateURL(\''+secId+'\',\''+v.id+'\')" />'+
        '<button class="a-pill" onclick="pickFile(\''+secId+'\',\''+v.id+'\')">📁 File</button>'+
        '<button class="a-pill" onclick="updateURL(\''+secId+'\',\''+v.id+'\')">✓ Set</button>'+
      '</div>'+
      '<div class="a-hint" id="hint-'+v.id+'"></div>'+
      '<button class="a-del-card" onclick="deleteVideo(\''+secId+'\',\''+v.id+'\')">Remove</button>'+
    '</div>';
  return el;
}

/* ── hero ── */
function refreshHeroPreview() {
  var url = document.getElementById('hero-url').value.trim();
  var shell = document.getElementById('hero-preview');
  if (url && Embed.valid(url)) {
    shell.innerHTML = Embed.html(url);
  } else {
    shell.innerHTML = '<div class="a-ph" style="background:linear-gradient(135deg,#1a1a2e,#0f0f1a)"><span>No video yet</span></div>';
  }
}
function setHero() {
  var url = document.getElementById('hero-url').value.trim();
  if (!url) { toast('Paste a URL first', false); return; }
  if (!Embed.valid(url)) { toast('Unrecognised URL format', false); return; }
  data.hero = url;
  Store.save(data);
  refreshHeroPreview();
  toast('Showreel saved ✓');
}
function clearHero() {
  data.hero = '';
  document.getElementById('hero-url').value = '';
  Store.save(data);
  refreshHeroPreview();
  toast('Showreel cleared');
}
function pickHeroFile() {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'video/mp4,video/webm,video/ogg';
  inp.onchange = function() {
    if (!inp.files[0]) return;
    document.getElementById('hero-url').value = 'assets/'+inp.files[0].name;
    toast('Copy "'+inp.files[0].name+'" into the assets/ folder, then click Set.');
  };
  inp.click();
}

/* ── calendly ── */
function saveCalendly() {
  var url = document.getElementById('calendly-url').value.trim();
  if (!url) { toast('Enter your Calendly URL', false); return; }
  data.calendly = url;
  Store.save(data);
  toast('Calendly link saved ✓');
}

/* ── sections ── */
function addSection() {
  var label = prompt('Section name (e.g. UGC, Podcast, Thumbnail):');
  if (!label || !label.trim()) return;
  data.sections.push({ id: Store.uid(), label: label.trim(), videos: [] });
  Store.save(data);
  renderAdmin();
  toast('Section "'+label.trim()+'" added ✓');
}

function renameSection(secId, val) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (sec) { sec.label = val; Store.save(data); toast('Renamed ✓'); }
}

function deleteSection(secId) {
  if (!confirm('Delete this entire section and all its videos?')) return;
  data.sections = data.sections.filter(function(s){ return s.id !== secId; });
  Store.save(data);
  renderAdmin();
  toast('Section deleted');
}

/* ── videos ── */
function addVideo(secId) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  sec.videos.push({ id: Store.uid(), title: 'New Video', views: '', url: '' });
  Store.save(data);
  renderAdmin();
  toast('Video slot added ✓');
}

function deleteVideo(secId, vidId) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  sec.videos = sec.videos.filter(function(v){ return v.id !== vidId; });
  Store.save(data);
  renderAdmin();
  toast('Video removed');
}

function updateField(secId, vidId, field, val) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  var vid = sec.videos.find(function(v){ return v.id === vidId; });
  if (!vid) return;
  vid[field] = val;
  Store.save(data);
}

function updateURL(secId, vidId) {
  var inp = document.getElementById('url-'+vidId);
  var url = inp.value.trim();
  var hint = document.getElementById('hint-'+vidId);
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  var vid = sec.videos.find(function(v){ return v.id === vidId; });
  if (!vid) return;
  if (url && !Embed.valid(url)) {
    hint.textContent = '⚠ Unrecognised URL. Try YouTube, Vimeo or .mp4';
    hint.style.color = '#f87171';
    return;
  }
  hint.textContent = url ? '✓ Valid' : '';
  hint.style.color = '#4ade80';
  vid.url = url;
  Store.save(data);
  // update preview
  var prev = document.getElementById('aprev-'+vidId);
  if (prev) {
    if (url) {
      prev.innerHTML = Embed.html(url);
    } else {
      prev.innerHTML = '<div class="a-ph" style="background:linear-gradient(150deg,#1c1c3a,#0d0d1f)"><span>No video</span></div>';
    }
  }
  toast('Video updated ✓');
}

function pickFile(secId, vidId) {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'video/mp4,video/webm,video/ogg';
  inp.onchange = function() {
    if (!inp.files[0]) return;
    var name = inp.files[0].name;
    document.getElementById('url-'+vidId).value = 'assets/'+name;
    toast('Copy "'+name+'" into assets/ folder, then click Set.');
  };
  inp.click();
}

/* ── init ── */
document.addEventListener('DOMContentLoaded', function() {
  data = Store.load();
  renderAdmin();
});
