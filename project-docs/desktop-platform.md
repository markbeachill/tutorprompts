# Draft Desk and desktop-platform 1.0.0

Draft Desk retains its existing website, desktop identity, editor choices, data folders, connection settings, updates and release pipeline. The application still builds offline after dependency installation. The only runtime refactor moves the isolated Electron window and local file handler into desktop/desktop-shell.js. The published toolkits and web UI are unchanged.

The shared platform owns the nine paths in desktop/desktop-platform.json. Changes to those paths should be made in desktop-platform/core and reviewed in both products. The shared editor exposes the lightweight textarea editor that Reflective Desktop uses. Inputs to Draft Desk remain its existing CodeMirror, Milkdown and teaching libraries. The applications have separate credentials, profiles and backups.

From desktop-platform, verify pins with python vendor.py ../tutorprompts ../reflectivewriter and node test.cjs. Use --install only on an intentional upgrade. Test this repository with the normal generator checks, library fingerprints and Draft Desk tests. In desktop run npm ci, npm run check and npm run smoke. Verify opening an existing library and its backup before publication. A new branded release needs its own version bump. The local Windows ZIP is an unsigned preview of 0.24.2 with the platform refactor.
