# Float 24x7 — static concept demo

Open `index.html` in a modern browser, or serve this folder with `python -m http.server 8000` and visit http://localhost:8000. Upload the files and `assets` folder to any static host. There is no build step, API, backend, booking, payment or messaging integration.

All images are conceptual, not venue photography. The dining, bar, rooftop and club scenes are AI-generated concept images. Venue hours, phone, exact address, menu and prices require client confirmation. Sample event dates and descriptions are fictional.

The page follows one evening in order: arrival, dining, bar, rooftop and club. A slim reading indicator and scene label support the scroll narrative. Motion is disabled for visitors who prefer reduced motion.

The four `.webp` scene images were made with the built-in image generator, using `lake-approach.png` as an architectural and colour reference. Their briefs were: a blue-hour dining room with lake-facing windows; an intimate amber-lit bar beside the night lake; a rooftop terrace at the last light of sunset; and a restrained violet-lit club scene. The original PNG is retained as a source asset; the page serves a smaller WebP copy.

Edit `events.js` to change the initial sample event list. The event editor stores changes only in the current browser's localStorage, not in the file or on other devices. Reset restores the defaults. Uploaded images are limited to 1 MB; browser storage limits still apply.

## Asset replacement and shot list

Replace `assets/lake-approach.webp` and the four `.webp` scenes with licensed venue photography once available, retaining the filenames or updating their references in `style.css`. Capture the approach, dining room, bar, Azzuree rooftop, Triton Club and lake at night with consistent eye level and lighting. Compress images for the web, and update conceptual labels only when imagery is verified as actual venue photography.

Scroll animation uses native scroll position and is disabled for reduced motion and simplified on small screens. With JavaScript unavailable, chapters remain in their original order and content remains readable; interactive demo tools require JavaScript. Web fonts fall back to system fonts when offline.

