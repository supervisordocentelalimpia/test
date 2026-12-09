# Heritage Quest — American Landmarks

Immersive English-learning pilot for CEVAZ La Limpia. The museum is a static HTTPS WebXR application, built with A-Frame and PeerJS. Six anonymous explorers share landmarks, a photo-restoration puzzle, civic and listening challenges, a chronological archive code, avatar studio and trophy.

## Stable entry

[Open the museum](https://supervisordocentelalimpia.github.io/test/american-landmarks/?room=cevaz-ll-heritage)

Use exactly the same link on each device; close older game tabs. On Quest, use Meta Quest Browser. Approve microphone permission and unlock audio using the on-screen button, then select Enter immersive VR. On desktop select Desktop / flat preview. Microphones can be muted after entry.

## Controls and accessibility

- Left stick: walk; press left stick: run; right stick: snap turn. Point and use trigger to select or hold.
- Hand tracking (compatible XR browser): point/pinch; left pinch in open space moves slowly. Release to stop.
- Head-gaze mode: dwell on interactive targets for 1.5 seconds. Use teleport markers if locomotion is uncomfortable.
- Desktop: WASD, Shift, arrow turns, mouse. Settings contains audio, graphics, reconnection and log export.
- In-world Explorer Settings: select Adaptive, Light or Standard graphics. Adaptive uses measured frame-time samples and changes foveation and reflection distance; light framebuffer scale is applied before XR entry. The FPS readout is measured in the running client, not an advertised hardware benchmark.
- Avatar Studio: the local avatar is visible only to its reflection camera.
- The Explorer Academy tutorial can be skipped.

## Network and deployment

- A-Frame 1.7.1 (Three r173 family), PeerJS 1.5.5; both pinned. Do not replace with an untested beta or engine release.
- PeerJS public signaling, six admission slots and WebRTC direct connections. Same-browser fallback cannot replace internet transport.
- TURN is optional but necessary on some restrictive networks. PeerJS's retired public TURN endpoints are not used. The [instructor setup](turn-setup.html) tests an authorized relay and generates a group link using temporary credentials. Do not commit provider API keys, long-lived TURN secrets or student details.
- GitHub Pages hosts the static app. A controlled coturn server in GitHub Actions validates relay-only ICE; it is not a permanent service for the school.
- The Apps Script receiver records anonymous event logs in the instructor's existing Google Sheet. It is not an attendance authority; the browser cannot guarantee delivery. Audio is never recorded or logged.
- Current telemetry is scoped to the default room configured by the receiver. Other rooms require corresponding receiver configuration before their events can be accepted.

## Release engineering

- `v7.2.html` is the optimized release. The public entry pages should point to the same validated build. Older version files are retained for rollback and provenance.
- `heritage-v7.2.js`: scene, interactions, UI layout, measured rendering diagnostics, adaptive graphics.
- `room-v7.2.js`: multiplayer and consent-based audio.
- `reflector-v7.2.js`: licensed Three.js reflection implementation.
- `network-config.js`: validation of temporary ICE configuration.
- `assets/` and `audio/`: locally cached photos, logo, animated GLBs and narration. See credits.html.

### Acceptance

The current suite is `.github/workflows/heritage-v72-qa.yml`. It verifies full browser gameplay, selected WebRTC relay candidates for data and audio, six independent clients and the seventh-slot refusal, responsive viewports, panel/image layout and a five-view WebGL draw-call benchmark. Keep the actual relay test; do not turn failures into success with allow-failure.

Locally: install Node.js and Google Chrome; run `npm install --no-save --no-package-lock playwright-core@1.51.1`, serve the repository root at `http://127.0.0.1:8091` using `python3 -m http.server 8091`, then run the relevant `node american-landmarks/qa-*-v72.cjs` scripts (or `qa-v72.cjs`). The relay test needs a controlled coturn endpoint in HQ_TEST_TURN; see workflow configuration. No production credentials are needed for QA.

V7.2 passed [all four acceptance jobs](https://github.com/supervisordocentelalimpia/test/actions/runs/48195725840). In the final five-view benchmark, 412 static meshes were combined into 59 groups and aggregate draw calls fell from 889 to 508 (42.9%). These are software-WebGL measurements, not Quest FPS.

**Physical acceptance remains essential:** test both Quest 3 and Quest 3S using the six actual devices, in the classroom network, for sustained frame time, voice and tracking. Chromium software rendering confirms functionality and relative draw calls, not headset FPS. Target at least the headset's selected refresh rate; avoid continuous locomotion if discomfort occurs.
