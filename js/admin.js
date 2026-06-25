/* admin.js — owner-only admin panel logic */
async function logout(){

  await supabaseClient.auth.signOut();

  location.href = 'login.html';

}


async function protectAdmin(){

  const {
    data:{session}
  } =
  await supabaseClient.auth.getSession();

  if(!session){

    location.href =
      'login.html';

    return;
  }

}

protectAdmin();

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
  var isMobile = window.innerWidth <= 768;

  data.sections.forEach(function(sec) {
    var secEl = document.createElement('div');
    secEl.className = 'a-section';
    secEl.id = 'asec-'+sec.id;
    secEl.innerHTML =
      '<div class="a-sec-header" onclick="toggleSection(\''+sec.id+'\')">'+
        '<div class="a-sec-left">'+
          '<span class="a-sec-chevron">&#9654;</span>'+
          '<span class="a-sec-drag" title="Drag to reorder" onclick="event.stopPropagation()">⠿</span>'+
          '<input class="a-sec-label" value="'+escHtml(sec.label)+'" onclick="event.stopPropagation()" onchange="renameSection(\''+sec.id+'\',this.value)" />'+
        '</div>'+
        '<div class="a-sec-actions">'+
          '<button class="a-icon-btn" onclick="event.stopPropagation();addVideo(\''+sec.id+'\')">+ Add Video</button>'+
          '<button class="a-icon-btn a-danger" onclick="event.stopPropagation();deleteSection(\''+sec.id+'\')">Delete</button>'+
        '</div>'+
      '</div>'+
      '<div class="a-cards" id="cards-'+sec.id+'"></div>';
    list.appendChild(secEl);

    if (!isMobile) {
      var cardsEl = document.getElementById('cards-'+sec.id);
      sec.videos.forEach(function(v, vi) {
        cardsEl.appendChild(makeVideoCard(sec.id, v, vi));
      });
      cardsEl.dataset.rendered = '1';
    }
  });
}

function toggleSection(secId) {
  var secEl = document.getElementById('asec-'+secId);
  var cards = document.getElementById('cards-'+secId);
  var expanding = !secEl.classList.contains('expanded');

  if (window.innerWidth <= 768) {
    // Accordion: collapse all others first
    document.querySelectorAll('.a-section.expanded').forEach(function(el) {
      el.classList.remove('expanded');
    });
  }

  if (expanding) {
    secEl.classList.add('expanded');
    // Lazy-load video cards on first open
    if (!cards.dataset.rendered) {
      var sec = data.sections.find(function(s){ return s.id === secId; });
      if (sec) {
        sec.videos.forEach(function(v, vi) {
          cards.appendChild(makeVideoCard(sec.id, v, vi));
        });
        cards.dataset.rendered = '1';
      }
    }
  }
}

function onStickySave() {
  saveCalendly();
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

/*function setHero() {
  var url = document.getElementById('hero-url').value.trim();
  if (!url) { toast('Paste a URL first', false); return; }
  if (!Embed.valid(url)) { toast('Unrecognised URL format', false); return; }
  data.hero = url;
  Store.save(data);
  refreshHeroPreview();
  toast('Showreel saved ✓');
}*/

async function setHero() {

  var url =
    document.getElementById('hero-url')
    .value
    .trim();

  if (!url) {
    toast('Paste a URL first', false);
    return;
  }

  const { error } =
    await supabaseClient
      .from('portfolio_settings')
      .update({
        value: url
      })
      .eq('key', 'hero_video');

  if (error) {
    console.error(error);
    toast('Failed to save', false);
    return;
  }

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
/*
function pickHeroFile() {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'video/mp4,video/webm,video/ogg';
  inp.onchange = function() {
    if (!inp.files[0]) return;
    document.getElementById('hero-url').value = 'assets/'+inp.files[0].name;
    toast('Copy "'+inp.files[0].name+'" into the assets/ folder, then click Set.');
  };
  inp.click();
}*/

async function pickHeroFile() {

  var inp = document.createElement('input');

  inp.type = 'file';
  inp.accept =
    'video/mp4,video/webm,video/ogg';

  inp.onchange = async function() {

    if (!inp.files[0]) return;

    try {

      toast('Uploading hero video...');

      const publicUrl =
        await uploadToSupabase(
          inp.files[0]
        );

      document.getElementById(
        'hero-url'
      ).value = publicUrl;

      refreshHeroPreview();

      toast(
        'Upload complete. Click Set Showreel'
      );

    } catch (err) {

      console.error(err);

      toast(
        'Upload failed',
        false
      );

    }

  };

  inp.click();
}

/* ── calendly ── */
/*function saveCalendly() {
  var url = document.getElementById('calendly-url').value.trim();
  if (!url) { toast('Enter your Calendly URL', false); return; }
  data.calendly = url;
  Store.save(data);
  toast('Calendly link saved ✓');
}*/

async function saveCalendly() {

  var url =
    document.getElementById('calendly-url')
    .value
    .trim();

  const { error } =
    await supabaseClient
      .from('portfolio_settings')
      .update({
        value: url
      })
      .eq('key', 'calendly_url');

  if (error) {
    console.error(error);
    toast('Failed to save', false);
    return;
  }

  toast('Calendly saved ✓');
}

/* ── sections ── */

/*
function addSection() {
  var label = prompt('Section name (e.g. UGC, Podcast, Thumbnail):');
  if (!label || !label.trim()) return;
  data.sections.push({ id: Store.uid(), label: label.trim(), videos: [] });
  Store.save(data);
  renderAdmin();
  toast('Section "'+label.trim()+'" added ✓');
}*/

async function addSection() {

  var label = prompt(
    'Section name (e.g. UGC, Podcast, Thumbnail):'
  );

  if (!label || !label.trim()) return;

  const { error } =
    await supabaseClient
      .from('portfolio_sections')
      .insert({
        name: label.trim()
      });

  if (error) {
    console.error(error);
    toast('Failed to add section', false);
    return;
  }

  toast('Section added ✓');

  setTimeout(function() {
    location.reload();
  }, 500);
}

function renameSection(secId, val) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (sec) { sec.label = val; Store.save(data); toast('Renamed ✓'); }
}

/*
function deleteSection(secId) {
  if (!confirm('Delete this entire section and all its videos?')) return;
  data.sections = data.sections.filter(function(s){ return s.id !== secId; });
  Store.save(data);
  renderAdmin();
  toast('Section deleted');
}*/

async function deleteSection(secId) {

  if (!confirm(
    'Delete this section and all videos inside it?'
  )) return;

  const section =
    data.sections.find(function(s) {
      return s.id === secId;
    });

  if (!section) return;

  // Delete all videos in this section
  const { error: videoError } =
    await supabaseClient
      .from('portfolio_videos')
      .delete()
      .eq('section', section.label);

  if (videoError) {
    console.error(videoError);
    toast('Failed deleting videos', false);
    return;
  }

  // Delete section
  const { error: sectionError } =
    await supabaseClient
      .from('portfolio_sections')
      .delete()
      .eq('id', secId);

  if (sectionError) {
    console.error(sectionError);
    toast('Failed deleting section', false);
    return;
  }

  toast('Section deleted ✓');

  setTimeout(function() {
    location.reload();
  }, 500);
}

/* ── videos ── */

/*
function addVideo(secId) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  sec.videos.push({ id: Store.uid(), title: 'New Video', views: '', url: '' });
  Store.save(data);
  renderAdmin();
  toast('Video slot added ✓');
}*/

async function addVideo(secId) {

  var sec = data.sections.find(function(s){
    return s.id === secId;
  });

  if (!sec) return;

  const { error } = await supabaseClient
    .from('portfolio_videos')
    .insert({
      section: sec.label,
      title: 'New Video',
      views: '',
      video_url: ''
    });

  if (error) {
    console.error(error);
    toast('Failed to add video', false);
    return;
  }

  location.reload();
}

/*
function deleteVideo(secId, vidId) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  sec.videos = sec.videos.filter(function(v){ return v.id !== vidId; });
  Store.save(data);
  renderAdmin();
  toast('Video removed');
}*/

async function deleteVideo(secId, vidId) {

  if (!confirm('Delete this video?')) return;

  const { error } = await supabaseClient
    .from('portfolio_videos')
    .delete()
    .eq('id', vidId);

  if (error) {
    console.error(error);
    toast('Delete failed', false);
    return;
  }

  toast('Video removed ✓');

  setTimeout(function() {
    location.reload();
  }, 500);
}

/*
function updateField(secId, vidId, field, val) {
  var sec = data.sections.find(function(s){ return s.id === secId; });
  if (!sec) return;
  var vid = sec.videos.find(function(v){ return v.id === vidId; });
  if (!vid) return;
  vid[field] = val;
  Store.save(data);
}*/

async function updateField(secId, vidId, field, val) {

  let updateData = {};

  if (field === 'title') {
    updateData.title = val;
  }

  if (field === 'views') {
    updateData.views = val;
  }

  const { error } = await supabaseClient
    .from('portfolio_videos')
    .update(updateData)
    .eq('id', vidId);

  if (error) {
    console.error(error);
    toast('Update failed', false);
    return;
  }

  toast('Saved ✓');
}

/*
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
}*/

async function updateURL(secId, vidId) {

  var inp = document.getElementById('url-' + vidId);
  var url = inp.value.trim();

  var hint = document.getElementById('hint-' + vidId);

  if (url && !Embed.valid(url)) {
    hint.textContent =
      '⚠ Unrecognised URL. Try YouTube, Vimeo or .mp4';

    hint.style.color = '#f87171';
    return;
  }

  const { error } = await supabaseClient
    .from('portfolio_videos')
    .update({
      video_url: url
    })
    .eq('id', vidId);

  if (error) {
    console.error(error);
    toast('Failed to save URL', false);
    return;
  }

  hint.textContent = url ? '✓ Saved' : '';
  hint.style.color = '#4ade80';

  var prev = document.getElementById('aprev-' + vidId);

  if (prev) {
    if (url) {
      prev.innerHTML = Embed.html(url);
    } else {
      prev.innerHTML =
        '<div class="a-ph" style="background:linear-gradient(150deg,#1c1c3a,#0d0d1f)"><span>No video</span></div>';
    }
  }

  toast('Video URL updated ✓');
}

async function uploadToSupabase(file) {

  const fileName =
    Date.now() + '-' + file.name;

  const { data, error } =
    await supabaseClient.storage
      .from('VIDEOS')
      .upload(fileName, file);

  if (error) {
    console.error(error);
    throw error;
  }

  const { data: publicUrlData } =
    supabaseClient.storage
      .from('VIDEOS')
      .getPublicUrl(fileName);

  return publicUrlData.publicUrl;
}

/*function pickFile(secId, vidId) {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'video/mp4,video/webm,video/ogg';
  inp.onchange = function() {
    if (!inp.files[0]) return;
    var name = inp.files[0].name;
    document.getElementById('url-'+vidId).value = 'assets/'+name;
    toast('Copy "'+name+'" into assets/ folder, then click Set.');
  };
  inp.click();
}*/

async function pickFile(secId, vidId) {

  var inp = document.createElement('input');

  inp.type = 'file';
  inp.accept =
    'video/mp4,video/webm,video/ogg';

  inp.onchange = async function() {

    if (!inp.files[0]) return;

    try {

      toast('Uploading video...');

      const publicUrl =
        await uploadToSupabase(
          inp.files[0]
        );

      document.getElementById(
        'url-' + vidId
      ).value = publicUrl;

      toast(
        'Upload complete. Click ✓ Set'
      );

    } catch (err) {

      console.error(err);

      toast(
        'Upload failed',
        false
      );

    }

  };

  inp.click();
}

/* ── init ── */
/*
document.addEventListener('DOMContentLoaded', function() {
  data = Store.load();
  renderAdmin();*/
/*
  document.addEventListener('DOMContentLoaded', async function() {

  const result = await supabaseClient
    .from('portfolio_videos')
    .select('*');

  if (result.error) {
    console.error(result.error);
    toast('Failed to load videos', false);
    return;
  }

  const sectionsMap = {};

  result.data.forEach(function(row) {

    if (!sectionsMap[row.section]) {
      sectionsMap[row.section] = {
        id: row.section.toLowerCase().replace(/\s+/g,'-'),
        label: row.section,
        videos: []
      };
    }

    sectionsMap[row.section].videos.push({
      id: row.id,
      title: row.title,
      views: row.views,
      url: row.video_url
    });

  });

  data = {
    hero: '',
    calendly: '',
    sections: Object.values(sectionsMap)
  };

  renderAdmin();
});*/


document.addEventListener('DOMContentLoaded', async function() {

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

  data = {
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

  renderAdmin();
  loadAbout();
  loadAndRenderTestimonials();

});

/* ═══════════════════════════════════════════════════════
   ABOUT SECTION
   Run sql/about.sql in Supabase SQL Editor to create tables.
   ═══════════════════════════════════════════════════════ */

var aboutData      = {};   /* about_section row */
var aboutToolsData = [];   /* tools rows */

async function loadAbout() {
  var res = await Promise.all([
    supabaseClient.from('about_section').select('*').limit(1).maybeSingle(),
    supabaseClient.from('tools').select('*').order('display_order', { ascending: true })
  ]);
  var aRes = res[0], tRes = res[1];
  if (!aRes.error && aRes.data) aboutData = aRes.data;
  if (!tRes.error && tRes.data)  aboutToolsData = tRes.data;
  renderAboutAdmin();
}

function renderAboutAdmin() {
  function setV(id, val) { var el = document.getElementById(id); if (el) el.value = val || ''; }

  /* Photo */
  var prev = document.getElementById('adm-portrait-prev');
  if (prev) {
    prev.innerHTML = aboutData.image_url
      ? '<img src="'+escHtml(aboutData.image_url)+'" alt="Profile photo">'
      : '<div class="a-ph">No photo yet</div>';
  }

  /* Content */
  setV('about-adm-badge',   aboutData.badge);
  setV('about-adm-heading', aboutData.heading);
  setV('about-adm-desc1',   aboutData.description_1);
  setV('about-adm-desc2',   aboutData.description_2);

  /* Stats */
  setV('about-adm-stat1-num', aboutData.stat1_num);   setV('about-adm-stat1-lbl', aboutData.stat1_label);
  setV('about-adm-stat2-num', aboutData.stat2_num);   setV('about-adm-stat2-lbl', aboutData.stat2_label);
  setV('about-adm-stat3-num', aboutData.stat3_num);   setV('about-adm-stat3-lbl', aboutData.stat3_label);
  setV('about-adm-stat4-num', aboutData.stat4_num);   setV('about-adm-stat4-lbl', aboutData.stat4_label);

  /* Tools */
  renderAboutToolsList();
}

/* Upserts the about_section row (insert on first save, update on subsequent) */
async function upsertAbout(payload) {
  if (aboutData.id) payload.id = aboutData.id;
  payload.updated_at = new Date().toISOString();
  var res = await supabaseClient.from('about_section').upsert(payload).select().single();
  if (res.error) throw res.error;
  aboutData = Object.assign(aboutData, res.data);
}

async function saveAboutContent() {
  try {
    await upsertAbout({
      badge:         document.getElementById('about-adm-badge').value.trim(),
      heading:       document.getElementById('about-adm-heading').value.trim(),
      description_1: document.getElementById('about-adm-desc1').value.trim(),
      description_2: document.getElementById('about-adm-desc2').value.trim(),
    });
    toast('About content saved ✓');
  } catch(e) { console.error(e); toast('Save failed', false); }
}

async function saveAboutStats() {
  try {
    await upsertAbout({
      stat1_num: document.getElementById('about-adm-stat1-num').value.trim(),
      stat1_label: document.getElementById('about-adm-stat1-lbl').value.trim(),
      stat2_num: document.getElementById('about-adm-stat2-num').value.trim(),
      stat2_label: document.getElementById('about-adm-stat2-lbl').value.trim(),
      stat3_num: document.getElementById('about-adm-stat3-num').value.trim(),
      stat3_label: document.getElementById('about-adm-stat3-lbl').value.trim(),
      stat4_num: document.getElementById('about-adm-stat4-num').value.trim(),
      stat4_label: document.getElementById('about-adm-stat4-lbl').value.trim(),
    });
    toast('Stats saved ✓');
  } catch(e) { console.error(e); toast('Save failed', false); }
}

async function uploadAboutPhoto() {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async function() {
    if (!inp.files[0]) return;
    toast('Uploading photo…');
    try {
      var file = inp.files[0];
      var path = 'about/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
      var up = await supabaseClient.storage.from('VIDEOS').upload(path, file);
      if (up.error) throw up.error;
      var url = supabaseClient.storage.from('VIDEOS').getPublicUrl(path).data.publicUrl;
      await upsertAbout({ image_url: url });
      renderAboutAdmin();
      toast('Photo updated ✓');
    } catch(e) { console.error(e); toast('Upload failed', false); }
  };
  inp.click();
}

async function clearAboutPhoto() {
  if (!confirm('Remove the profile photo?')) return;
  try {
    await upsertAbout({ image_url: '' });
    renderAboutAdmin();
    toast('Photo removed');
  } catch(e) { toast('Failed', false); }
}

/* ── Tools list ── */
function renderAboutToolsList() {
  var list = document.getElementById('about-tools-list');
  if (!list) return;
  list.innerHTML = '';
  if (!aboutToolsData.length) {
    list.innerHTML = '<div class="testi-empty">No tools yet. Click <strong>＋ Add Tool</strong>.</div>';
    return;
  }
  aboutToolsData.forEach(function(t) {
    var el = makeToolCard(t);
    el.addEventListener('dragstart', function(e){ onToolDragStart(e, t.id); });
    el.addEventListener('dragover',  onToolDragOver);
    el.addEventListener('dragleave', onToolDragLeave);
    el.addEventListener('drop',      function(e){ onToolDrop(e, t.id); });
    el.addEventListener('dragend',   onToolDragEnd);
    list.appendChild(el);
  });
}

function makeToolCard(t) {
  var el = document.createElement('div');
  el.className = 'tool-adm-card' + (t.is_active ? '' : ' inactive');
  el.id = 'toolcard-'+t.id;
  el.setAttribute('draggable', 'true');
  el.innerHTML =
    '<span class="testi-drag">⠿</span>'+
    '<input class="a-field" value="'+escHtml(t.name||'')+'" placeholder="Tool name">'+
    '<button class="testi-toggle-btn'+(t.is_active?'':' is-hidden')+'" onclick="toggleAboutTool(\''+t.id+'\')">'+
      (t.is_active ? '● Visible' : '○ Hidden')+'</button>'+
    '<button class="testi-save-btn" onclick="saveAboutTool(\''+t.id+'\',this)">Save</button>'+
    '<button class="testi-del-btn" onclick="deleteAboutTool(\''+t.id+'\')">Delete</button>';
  return el;
}

async function addAboutTool() {
  var maxOrd = aboutToolsData.reduce(function(m,t){ return Math.max(m, t.display_order||0); }, -1);
  var res = await supabaseClient.from('tools')
    .insert({ name:'New Tool', display_order: maxOrd+1, is_active: true })
    .select().single();
  if (res.error) { toast('Failed', false); return; }
  aboutToolsData.push(res.data);
  renderAboutToolsList();
  toast('Tool added ✓');
  var el = document.getElementById('toolcard-'+res.data.id);
  if (el) { el.scrollIntoView({ behavior:'smooth', block:'nearest' }); el.querySelector('input').focus(); }
}

async function saveAboutTool(id, btn) {
  var card = document.getElementById('toolcard-'+id);
  if (!card) return;
  var name = card.querySelector('input.a-field').value.trim();
  var orig = btn.textContent; btn.textContent = 'Saving…'; btn.disabled = true;
  var res = await supabaseClient.from('tools').update({ name: name }).eq('id', id);
  btn.disabled = false;
  if (res.error) { toast('Failed', false); btn.textContent = orig; return; }
  var t = aboutToolsData.find(function(x){ return x.id===id; });
  if (t) t.name = name;
  btn.textContent = 'Saved ✓';
  setTimeout(function(){ btn.textContent = 'Save'; }, 1800);
  toast('Tool saved ✓');
}

async function deleteAboutTool(id) {
  if (!confirm('Delete this tool?')) return;
  var res = await supabaseClient.from('tools').delete().eq('id', id);
  if (res.error) { toast('Failed', false); return; }
  aboutToolsData = aboutToolsData.filter(function(t){ return t.id!==id; });
  renderAboutToolsList();
  toast('Tool deleted ✓');
}

async function toggleAboutTool(id) {
  var t = aboutToolsData.find(function(x){ return x.id===id; });
  if (!t) return;
  var next = !t.is_active;
  var res = await supabaseClient.from('tools').update({ is_active: next }).eq('id', id);
  if (res.error) { toast('Failed', false); return; }
  t.is_active = next;
  renderAboutToolsList();
  toast(next ? 'Now visible ✓' : 'Hidden');
}

/* ── Tool drag-and-drop ── */
var _toolDragId = null;
function onToolDragStart(e, id) {
  _toolDragId = id;
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(function(){ e.target.style.opacity='.35'; }, 0);
}
function onToolDragOver(e)  { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }
function onToolDragLeave(e) { e.currentTarget.classList.remove('drag-over'); }
async function onToolDrop(e, targetId) {
  e.preventDefault(); e.currentTarget.classList.remove('drag-over');
  if (!_toolDragId || _toolDragId===targetId) return;
  var src = aboutToolsData.find(function(t){ return t.id===_toolDragId; });
  var tgt = aboutToolsData.find(function(t){ return t.id===targetId; });
  if (!src || !tgt) return;
  var tmp = src.display_order; src.display_order = tgt.display_order; tgt.display_order = tmp;
  aboutToolsData.sort(function(a,b){ return (a.display_order||0)-(b.display_order||0); });
  renderAboutToolsList();
  await Promise.all([
    supabaseClient.from('tools').update({ display_order: src.display_order }).eq('id', src.id),
    supabaseClient.from('tools').update({ display_order: tgt.display_order }).eq('id', tgt.id),
  ]);
  toast('Reordered ✓');
}
function onToolDragEnd(e) {
  if (e.target) e.target.style.opacity='';
  _toolDragId = null;
  document.querySelectorAll('.tool-adm-card').forEach(function(el){ el.classList.remove('drag-over'); });
}

/* ═══════════════════════════════════════════════════════
   TESTIMONIALS
   Required Supabase table (run once in SQL editor):

   CREATE TABLE testimonials (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     name TEXT NOT NULL DEFAULT '',
     role TEXT DEFAULT '',
     platform TEXT DEFAULT '',
     followers TEXT DEFAULT '',
     review TEXT DEFAULT '',
     rating INTEGER DEFAULT 5,
     avatar_url TEXT DEFAULT '',
     display_order INTEGER DEFAULT 0,
     is_active BOOLEAN DEFAULT true,
     created_at TIMESTAMPTZ DEFAULT now()
   );
   ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "public read" ON testimonials FOR SELECT USING (true);
   CREATE POLICY "auth write" ON testimonials FOR ALL USING (auth.role() = 'authenticated');
   ═══════════════════════════════════════════════════════ */

var tData = [];

async function loadAndRenderTestimonials() {
  var list = document.getElementById('testi-list');
  if (!list) return;

  list.innerHTML = '<div class="testi-empty testi-loading">Loading testimonials…</div>';

  var res = await supabaseClient
    .from('testimonials')
    .select('*')
    .order('display_order', { ascending: true });

  if (res.error) {
    /* 42P01 = PostgreSQL "undefined_table"; message check is a fallback */
    var missing = res.error.code === '42P01' ||
      (res.error.message && res.error.message.indexOf('does not exist') !== -1);
    if (missing) {
      showTestiSetup(list);
    } else {
      list.innerHTML =
        '<div class="testi-empty">⚠ Supabase error: ' + escHtml(res.error.message) +
        '<br><br><button class="btn btn-outline" onclick="loadAndRenderTestimonials()" style="margin-top:8px">↺ Retry</button></div>';
    }
    return;
  }

  tData = res.data || [];
  renderTestimonials();
}

var TESTI_SQL = [
  "CREATE TABLE IF NOT EXISTS public.testimonials (",
  "  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,",
  "  name          TEXT        NOT NULL DEFAULT '',",
  "  role          TEXT        DEFAULT '',",
  "  platform      TEXT        DEFAULT '',",
  "  followers     TEXT        DEFAULT '',",
  "  review        TEXT        DEFAULT '',",
  "  rating        INTEGER     DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),",
  "  avatar_url    TEXT        DEFAULT '',",
  "  display_order INTEGER     DEFAULT 0,",
  "  is_active     BOOLEAN     DEFAULT true,",
  "  created_at    TIMESTAMPTZ DEFAULT now()",
  ");",
  "",
  "ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;",
  "",
  "CREATE POLICY \"testimonials_public_select\"",
  "  ON public.testimonials FOR SELECT USING (true);",
  "",
  "CREATE POLICY \"testimonials_auth_insert\"",
  "  ON public.testimonials FOR INSERT",
  "  WITH CHECK (auth.role() = 'authenticated');",
  "",
  "CREATE POLICY \"testimonials_auth_update\"",
  "  ON public.testimonials FOR UPDATE",
  "  USING (auth.role() = 'authenticated');",
  "",
  "CREATE POLICY \"testimonials_auth_delete\"",
  "  ON public.testimonials FOR DELETE",
  "  USING (auth.role() = 'authenticated');"
].join('\n');

function showTestiSetup(list) {
  list.innerHTML =
    '<div class="testi-setup">'+
      '<div class="testi-setup-icon">🗄️</div>'+
      '<h3 class="testi-setup-title">One-time setup required</h3>'+
      '<p class="testi-setup-desc">'+
        'The <code>testimonials</code> table doesn\'t exist yet in your Supabase project. '+
        'Follow these steps to create it, then click <strong>Retry</strong>.'+
      '</p>'+
      '<ol class="testi-setup-steps">'+
        '<li>Open your <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">Supabase Dashboard</a></li>'+
        '<li>Navigate to <strong>SQL Editor</strong> → <strong>New query</strong></li>'+
        '<li>Paste the SQL below and click <strong>Run</strong></li>'+
        '<li>Come back here and click <strong>Retry</strong></li>'+
      '</ol>'+
      '<div class="testi-sql-wrap">'+
        '<button class="testi-copy-btn" id="testi-copy-btn" onclick="copyTestiSQL()">Copy SQL</button>'+
        '<pre class="testi-sql-pre" id="testi-sql-pre">'+escHtml(TESTI_SQL)+'</pre>'+
      '</div>'+
      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'+
        '<button class="btn btn-primary" onclick="loadAndRenderTestimonials()">↺ Retry</button>'+
        '<a class="btn btn-outline" href="sql/testimonials.sql" download>⬇ Download .sql</a>'+
      '</div>'+
    '</div>';
}

function copyTestiSQL() {
  var btn = document.getElementById('testi-copy-btn');
  navigator.clipboard.writeText(TESTI_SQL).then(function() {
    btn.textContent = '✓ Copied!';
    btn.style.background = 'rgba(74,222,128,.2)';
    btn.style.borderColor = 'rgba(74,222,128,.4)';
    btn.style.color = '#4ade80';
    setTimeout(function() {
      btn.textContent = 'Copy SQL';
      btn.style.background = '';
      btn.style.borderColor = '';
      btn.style.color = '';
    }, 2200);
  }).catch(function() {
    /* fallback: select the text */
    var pre = document.getElementById('testi-sql-pre');
    var range = document.createRange();
    range.selectNodeContents(pre);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    if (btn) btn.textContent = 'Selected ✓';
    setTimeout(function(){ if (btn) btn.textContent = 'Copy SQL'; }, 2000);
  });
}

function renderTestimonials() {
  var list = document.getElementById('testi-list');
  if (!list) return;
  list.innerHTML = '';
  if (!tData.length) {
    list.innerHTML = '<div class="testi-empty">No testimonials yet.<br>Click <strong>＋ Add</strong> to create the first one.</div>';
    return;
  }
  tData.forEach(function(t) {
    var el = makeTestiAdminCard(t);
    el.addEventListener('dragstart', function(e){ onTestiDragStart(e, t.id); });
    el.addEventListener('dragover',  onTestiDragOver);
    el.addEventListener('dragleave', onTestiDragLeave);
    el.addEventListener('drop',      function(e){ onTestiDrop(e, t.id); });
    el.addEventListener('dragend',   onTestiDragEnd);
    list.appendChild(el);
  });
}

function makeTestiAdminCard(t) {
  var el = document.createElement('div');
  el.className = 'testi-adm-card' + (t.is_active ? '' : ' inactive');
  el.id = 'tcard-' + t.id;
  el.setAttribute('draggable', 'true');

  var initials = (t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]||''; }).join('').slice(0,2).toUpperCase();
  var avatarInner = t.avatar_url
    ? '<img src="'+escHtml(t.avatar_url)+'" alt=""><div class="av-edit">📷</div>'
    : initials + '<div class="av-edit">📷</div>';

  var starOpts = '';
  for (var i = 1; i <= 5; i++) {
    starOpts += '<option value="'+i+'"'+(i===(t.rating||5)?' selected':'')+'>'+i+' ★</option>';
  }

  el.innerHTML =
    '<div class="testi-adm-avatar" title="Click to change avatar" onclick="uploadTestiAvatar(\''+t.id+'\')">'+avatarInner+'</div>'+
    '<div class="testi-adm-body">'+
      '<div class="testi-adm-row">'+
        '<input class="a-field" placeholder="Client name" value="'+escHtml(t.name||'')+'">'+
        '<input class="a-field" placeholder="Role / Title" value="'+escHtml(t.role||'')+'">'+
      '</div>'+
      '<div class="testi-adm-row3">'+
        '<input class="a-field" placeholder="Platform (Instagram…)" value="'+escHtml(t.platform||'')+'">'+
        '<input class="a-field" placeholder="Followers (280K)" value="'+escHtml(t.followers||'')+'">'+
        '<select class="testi-star-select">'+starOpts+'</select>'+
      '</div>'+
      '<textarea class="a-field testi-adm-textarea" placeholder="Review text…">'+escHtml(t.review||'')+'</textarea>'+
      '<div class="testi-adm-footer">'+
        '<span class="testi-drag" title="Drag to reorder">⠿</span>'+
        '<button class="testi-toggle-btn'+(t.is_active?'':' is-hidden')+'" onclick="toggleTestimonial(\''+t.id+'\')">'+
          (t.is_active ? '● Visible' : '○ Hidden')+'</button>'+
        '<button class="testi-save-btn" onclick="saveTestimonial(\''+t.id+'\',this)">Save</button>'+
        '<button class="testi-del-btn" onclick="deleteTestimonial(\''+t.id+'\')">Delete</button>'+
      '</div>'+
    '</div>';
  return el;
}

async function addTestimonial() {
  var maxOrder = tData.reduce(function(m,t){ return Math.max(m, t.display_order||0); }, -1);
  var res = await supabaseClient
    .from('testimonials')
    .insert({ name:'New Client', role:'', platform:'', followers:'', review:'Great work!', rating:5, display_order: maxOrder+1, is_active: true })
    .select()
    .single();
  if (res.error) { toast('Failed to add testimonial', false); return; }
  tData.push(res.data);
  renderTestimonials();
  toast('Testimonial added ✓');
  var el = document.getElementById('tcard-'+res.data.id);
  if (el) el.scrollIntoView({ behavior:'smooth', block:'nearest' });
}

async function saveTestimonial(id, btn) {
  var card = document.getElementById('tcard-'+id);
  if (!card) return;
  var inputs   = card.querySelectorAll('input.a-field');
  var textarea = card.querySelector('textarea');
  var select   = card.querySelector('select');
  var payload  = {
    name:      inputs[0].value.trim(),
    role:      inputs[1].value.trim(),
    platform:  inputs[2].value.trim(),
    followers: inputs[3].value.trim(),
    rating:    parseInt(select.value) || 5,
    review:    textarea.value.trim(),
  };
  var orig = btn.textContent;
  btn.textContent = 'Saving…';
  btn.disabled = true;
  var res = await supabaseClient.from('testimonials').update(payload).eq('id', id);
  btn.disabled = false;
  if (res.error) { toast('Save failed', false); btn.textContent = orig; return; }
  var t = tData.find(function(x){ return x.id===id; });
  if (t) Object.assign(t, payload);
  btn.textContent = 'Saved ✓';
  setTimeout(function(){ btn.textContent = 'Save'; }, 1800);
  toast('Testimonial saved ✓');
}

async function deleteTestimonial(id) {
  if (!confirm('Delete this testimonial?')) return;
  var res = await supabaseClient.from('testimonials').delete().eq('id', id);
  if (res.error) { toast('Delete failed', false); return; }
  tData = tData.filter(function(t){ return t.id!==id; });
  renderTestimonials();
  toast('Deleted ✓');
}

async function toggleTestimonial(id) {
  var t = tData.find(function(x){ return x.id===id; });
  if (!t) return;
  var next = !t.is_active;
  var res = await supabaseClient.from('testimonials').update({ is_active: next }).eq('id', id);
  if (res.error) { toast('Failed', false); return; }
  t.is_active = next;
  renderTestimonials();
  toast(next ? 'Now visible ✓' : 'Hidden from site');
}

async function uploadTestiAvatar(id) {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async function() {
    if (!inp.files[0]) return;
    toast('Uploading avatar…');
    try {
      var file = inp.files[0];
      var path = 'avatars/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
      var up = await supabaseClient.storage.from('VIDEOS').upload(path, file);
      if (up.error) throw up.error;
      var pub = supabaseClient.storage.from('VIDEOS').getPublicUrl(path);
      var url = pub.data.publicUrl;
      var res = await supabaseClient.from('testimonials').update({ avatar_url: url }).eq('id', id);
      if (res.error) throw res.error;
      var t = tData.find(function(x){ return x.id===id; });
      if (t) t.avatar_url = url;
      renderTestimonials();
      toast('Avatar updated ✓');
    } catch(e) { console.error(e); toast('Upload failed', false); }
  };
  inp.click();
}

/* ── Drag-to-reorder ── */
var _dragId = null;

function onTestiDragStart(e, id) {
  _dragId = id;
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(function(){ e.target.style.opacity='.35'; }, 0);
}
function onTestiDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}
function onTestiDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}
async function onTestiDrop(e, targetId) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  if (!_dragId || _dragId === targetId) return;
  var src = tData.find(function(t){ return t.id===_dragId; });
  var tgt = tData.find(function(t){ return t.id===targetId; });
  if (!src || !tgt) return;
  var tmp = src.display_order; src.display_order = tgt.display_order; tgt.display_order = tmp;
  tData.sort(function(a,b){ return (a.display_order||0)-(b.display_order||0); });
  renderTestimonials();
  await Promise.all([
    supabaseClient.from('testimonials').update({ display_order: src.display_order }).eq('id', src.id),
    supabaseClient.from('testimonials').update({ display_order: tgt.display_order }).eq('id', tgt.id),
  ]);
  toast('Reordered ✓');
}
function onTestiDragEnd(e) {
  if (e.target) e.target.style.opacity='';
  _dragId = null;
  document.querySelectorAll('.testi-adm-card').forEach(function(el){ el.classList.remove('drag-over'); });
}
