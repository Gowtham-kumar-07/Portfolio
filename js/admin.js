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

});




