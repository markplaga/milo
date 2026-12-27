# Milo

Run npm ci and npm run dev. Build with npm run build and serve dist over HTTPS for camera access. WebGL 2 is required. For a browser smoke test run the dev server on port 3000 and run node test.mjs on Linux with /usr/bin/chromium.

Choose a place at the top, drag to rotate Milo through 360 degrees and tap to pet. Use the dock to play and take photos. Settings controls captions and optional browser speech.

AR Walk uses the rear camera and estimates movement from device motion events. Tap the ground to guide Milo manually. End walk releases the camera. Keep an eye on your surroundings. This is a camera overlay without surface reconstruction, occlusion, or obstacle awareness. Milo is an articulated 3D model with procedural fur and inverse kinematics for the legs. The scenery uses photographs projected onto 3D surfaces.

On iPhone, open the HTTPS link directly in Safari. Grant camera and motion permissions. Choose Snapshot, Share or save image, then Save Image. If file sharing is unavailable, use Download photo or touch and hold the preview. No camera footage is uploaded.

## Publishing

GitHub Pages serves the root of main. Edit the app in src, run npm run pages, then commit the updated root index.html, assets and WebP images along with the source changes.
