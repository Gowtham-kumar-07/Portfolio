/* embed.js — convert any URL to embeddable src */
var Embed = (function () {
  function parse(url) {
    if (!url || !url.trim()) return null;
    url = url.trim();
    var m;
    m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return { type:'iframe', src:'https://www.youtube.com/embed/'+m[1]+'?rel=0' };
    m = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/);
    if (m) return { type:'iframe', src:'https://www.youtube.com/embed/'+m[1]+'?rel=0' };
    m = url.match(/vimeo\.com\/(\d+)/);
    if (m) return { type:'iframe', src:'https://player.vimeo.com/video/'+m[1] };
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return { type:'video', src: url };
    return null;
  }
  function html(url, ratio) {
    var e = parse(url);
    if (!e) return '';
    if (e.type === 'iframe') return '<iframe src="'+e.src+'" allowfullscreen allow="encrypted-media" style="width:100%;height:100%;border:none;display:block"></iframe>';
    return '<video src="'+e.src+'" controls playsinline style="width:100%;height:100%;object-fit:cover;display:block"></video>';
  }
  function valid(url) { return !!parse(url); }
  return { parse: parse, html: html, valid: valid };
})();
