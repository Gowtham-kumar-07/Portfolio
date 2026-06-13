═══════════════════════════════════════════════════
  Reel Creator Portfolio — Quick Start Guide
═══════════════════════════════════════════════════

FILES
-----
portfolio/
├── index.html        ← Public website (share this URL)
├── admin.html        ← YOUR private panel (never share)
├── css/
│   ├── style.css     ← Public site styles
│   └── admin.css     ← Admin panel styles
├── js/
│   ├── store.js      ← Shared data layer (localStorage)
│   ├── embed.js      ← URL parser (YouTube/Vimeo/mp4)
│   ├── main.js       ← Public site renderer
│   └── admin.js      ← Admin panel logic
└── assets/           ← Drop your local video files here

HOW TO USE
----------
1. Open admin.html in your browser
2. Set your Calendly link (all Book-a-Call buttons use this)
3. Set your showreel video URL
4. Add/rename sections (UGC, Podcast, Thumbnail, etc.)
5. Paste video URLs into each card — they go live INSTANTLY
   (no export, no copying files needed)

SUPPORTED VIDEO URLS
--------------------
• https://youtu.be/VIDEO_ID
• https://youtube.com/watch?v=VIDEO_ID
• https://youtube.com/shorts/VIDEO_ID
• https://vimeo.com/VIDEO_ID
• assets/your-file.mp4  (local — copy file to assets/ first)

DEPLOYING
---------
Upload the whole portfolio/ folder to any web host:
  Netlify, Vercel, GitHub Pages, cPanel, etc.

NOTE: localStorage works per-browser. After deploying,
run the admin panel on the same device/browser you'll
always use to manage content.

For multi-device management, replace localStorage in
store.js with a free Firestore or Supabase backend.
═══════════════════════════════════════════════════
