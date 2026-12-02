# Atlas interaction on the current Windows device

Measured 2 December 2026 with `node tools/map-benchmark.mjs` at 1920 × 1080 in headless Chrome 158. The same local assets, camera, scripted drag/zoom path and browser were used. The run's native GPU renderer identified the AMD Radeon 860M through ANGLE Direct3D11. A separate SwiftShader run represents software rendering, not this device's normal accelerated path. Both loaded every requested tile, recorded no HTTP or page errors, and moved the map during drag and zoom.

| Renderer / scenario | Pan callback rate | Zoom callback rate | >50 ms callback gaps |
| --- | ---: | ---: | ---: |
| AMD Radeon 860M, relief on | 59.85/s | 59.58/s | 0 pan; 1 zoom |
| AMD Radeon 860M, relief off | 59.72/s | 60.09/s | 0 pan; 0 zoom |
| SwiftShader, relief on | 3.13/s | 2.83/s | 13 pan; 15 zoom |
| SwiftShader, relief off | 3.49/s | 4.26/s | 16 pan; 17 zoom |

These numbers measure `requestAnimationFrame` callback cadence over six-second interaction windows, **not presented frames**. They are machine- and cache-dependent. They establish that this actual Windows device's GPU path is responsive at 1920 pixels and that software-only rendering remains poor. They do not establish low-end laptop, phone, Safari, or hosted-service performance. The separate visual review still finds the close Italian land relief soft despite a legible modern shoreline and distinct sea; appearance remains open.
