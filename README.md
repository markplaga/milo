# Milo

Run npm ci and npm run dev. Build with npm run build and serve dist over HTTPS for camera access. WebGL 2 is required. For a browser smoke test run the dev server on port 3000 and run node test.mjs on Linux with /usr/bin/chromium.

Choose a place at the top, drag to orbit the camera around Milo and pinch or scroll to zoom, tap him to pet, or rub his head, chest or back to scratch him. Use the dock to play and take photos. Settings controls captions and optional browser speech.

AR Walk uses the rear camera and estimates movement from device motion events. Tap the ground to guide Milo manually. End walk releases the camera. Keep an eye on your surroundings. This is a camera overlay without surface reconstruction, occlusion, or obstacle awareness. Milo is an articulated 3D model with procedural fur and inverse kinematics for the legs. The scenery uses photographs projected onto 3D surfaces.

On iPhone, open the HTTPS link directly in Safari. Grant camera and motion permissions. Choose Snapshot, Share or save image, then Save Image. If file sharing is unavailable, use Download photo or touch and hold the preview. No camera footage is uploaded.

## Publishing

GitHub Pages serves the root of main. Edit the app in src, run npm run pages, then commit the updated root index.html, assets and WebP images along with the source changes.

## Movement and sound

Walk and Fetch adapt Milo’s steps to his speed and turns. Scratch him with short strokes while he stands still. Use Tricks for Bark or Whimper. Puppy sounds unlock on the first touch and can be muted in Settings. Talk uses the speech voice installed in your browser or operating system. Read thoughts aloud adds speech to the other actions. The three dog effects are generated sound clips.

Run node dog.test.mjs to check the poses and planted foot positions without a browser.

Milo starts playing on his own in the four virtual locations. His routine includes play bows, exploring, sniffing, offering a paw and resting with his head down. AR Walk leaves movement under your control.

## Fetch and camera controls

Tap Fetch once. Pick up the green ball at the lower right and flick it toward the desired direction. A longer stroke sends the ball farther. A tap alternates sides with varied angles and distances. Milo brings the ball back for another throw. Tap End fetch to stop. Changing locations also ends the game.

In virtual environments the camera follows Milo and eases around turns. Drag vertically to adjust the viewing height. The distant views are 360-degree panoramas with ground projection, so the camera can orbit the play area but cannot explore beyond it.

## Location photography

The four panoramas and their previews are scaled WebP versions of [Poly Haven CC0 assets](https://polyhaven.com/license).

- [Epping Forest 01](https://polyhaven.com/a/epping_forest_01) by Andreas Mischok
- [Ingwe Beach Sunny](https://polyhaven.com/a/ingwe_beach_sunny) by Dario Barresi and Jenelle van Heerden
- [Sunny Vondelpark](https://polyhaven.com/a/sunny_vondelpark) by Greg Zaal
- [Alps Field](https://polyhaven.com/a/alps_field) by Andreas Mischok
