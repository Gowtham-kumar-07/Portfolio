/* embed.js — convert any URL to embeddable src or thumbnail */
var Embed = (function () {
  function ytId(url) {
    var m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  function vmId(url) {
    var m = url.match(/vimeo\.com\/(\d+)/);
    return m ? m[1] : null;
  }

  function parse(url) {
    if (!url || !url.trim()) return null;
    url = url.trim();
    var id;
    id = ytId(url);
    if (id) return { type:'iframe', src:'https://www.youtube.com/embed/'+id+'?rel=0' };
    id = vmId(url);
    if (id) return { type:'iframe', src:'https://player.vimeo.com/video/'+id };
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return { type:'video', src: url };
    return null;
  }

  function html(url) {
    var e = parse(url);
    if (!e) return '';
    if (e.type === 'iframe') return '<iframe src="'+e.src+'" allowfullscreen allow="encrypted-media" style="width:100%;height:100%;border:none;display:block"></iframe>';
    return '<video src="'+e.src+'" controls playsinline style="width:100%;height:100%;object-fit:cover;display:block"></video>';
  }

  /* Returns thumbnail config for the URL, or null if not supported */
  function thumb(url) {
    if (!url || !url.trim()) return null;
    url = url.trim();
    var id;
    id = ytId(url);
    if (id) return {
      type: 'img',
      src: 'https://img.youtube.com/vi/'+id+'/maxresdefault.jpg',
      fallback: 'https://img.youtube.com/vi/'+id+'/hqdefault.jpg'
    };
    id = vmId(url);
    if (id) return { type: 'vimeo', id: id };
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return { type: 'video', src: url };
    return null;
  }

  function valid(url) { return !!parse(url); }
  return { parse: parse, html: html, thumb: thumb, valid: valid };
})();
