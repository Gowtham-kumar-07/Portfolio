/* store.js — shared localStorage layer */
var Store = (function () {
  var KEY = 'reel_portfolio_v1';
  var defaults = {
    hero: '',
    calendly: 'https://calendly.com/your-link',
    sections: [
      { id:'s1', label:'Brand Reels', videos:[
        { id:'v1', title:'Premium Brand Film',    views:'1.7M', url:'' },
        { id:'v2', title:'Creator Hook Reel',     views:'1.2M', url:'' },
        { id:'v3', title:'Product Launch Cut',    views:'980K', url:'' }
      ]},
      { id:'s2', label:'Talking Head', videos:[
        { id:'v4', title:'CEO Thought Leadership',views:'1.4M', url:'' },
        { id:'v5', title:'Expert Interview',      views:'860K', url:'' },
        { id:'v6', title:'Founder Story',         views:'720K', url:'' }
      ]}
    ]
  };
  function load() {
    try { var r = localStorage.getItem(KEY); return r ? JSON.parse(r) : JSON.parse(JSON.stringify(defaults)); }
    catch(e) { return JSON.parse(JSON.stringify(defaults)); }
  }
  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('portfolioUpdate', { detail: data }));
  }
  function uid() { return 'x' + Math.random().toString(36).slice(2,9); }
  return { load: load, save: save, uid: uid };
})();
