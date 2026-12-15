# LanceVia Tracker

Desktop time tracker for LanceVia hourly contracts. A Freelancer turns tracking on for a contract, and the app records time in fixed slots with a screenshot and activity counts that the Client reviews on the web. Windows and Linux (X11 only).

## 1. Install

1.1. Download the latest release from the Releases page of this repository: `lancevia-tracker-linux.deb` or `lancevia-tracker-windows.exe`.

1.2. System requirements:

| System  | Version                                           |
| :------ | :------------------------------------------------ |
| Linux   | Ubuntu 22.04 or newer, Debian 12 or newer, on X11 |
| Windows | Windows 10 or newer                               |

Wayland and macOS are not supported. On Ubuntu choose "Ubuntu on Xorg" at the login screen.

1.3. On Linux:

```bash
sudo apt install ./lancevia-tracker-linux.deb
lancevia-tracker
```

1.4. On Windows run the `.exe`. It is not signed, so SmartScreen shows a warning: choose "More info", then "Run anyway".

1.5. To check a download against the release checksums: `sha256sum -c SHA256SUMS.txt --ignore-missing`.

## 2. Use

2.1. Sign in with your LanceVia Freelancer account. Sign-in opens your browser, so the app never sees your password.

2.2. Pick one of your active hourly contracts, add a memo, and switch tracking on. Switch it off when you stop.

2.3. Turn tracking **off** before closing the window. Closing it while tracking loses the segment in progress.

2.4. What a segment holds:

| Recorded                                     | Never read or recorded                       |
| :------------------------------------------- | :------------------------------------------- |
| One screenshot of the main screen per slot   | What you type (key presses are only counted) |
| Title of the active window at the screenshot | Screen content at any other moment           |
| Your memo at that moment                     | Webcam, microphone, clipboard, files         |
| Counts of key presses, clicks and scrolls    |                                              |
| Which tenths of the slot had any input       |                                              |

## 3. Develop

3.1. Prerequisites: Node 24 (`.nvmrc`), pnpm, and the LanceVia services running locally (gateway, Keycloak, contract and file services). Tracking needs an X11 session or Windows.

3.2. Install and run:

```bash
pnpm install
pnpm dev
```

3.3. On Linux, Electron's sandbox needs its helper owned by root once after install (the `.deb` does this itself):

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

3.4. Settings, all optional (defaults point at the local stack). Addresses must be HTTPS except `localhost`. The slot length comes from the server, so nothing to set here.

| Variable           | Default                                 |
| :----------------- | :-------------------------------------- |
| `LANCEVIA_ISSUER`  | `http://localhost:8082/realms/lancevia` |
| `LANCEVIA_API_URL` | `http://localhost:8080`                 |
| `LANCEVIA_WEB_URL` | `http://localhost:3000`                 |

3.5. Project structure:

```text
src/
├── main/
│   ├── auth/       oidc, callback, token-store, session-service
│   ├── api/        client, contracts, uploads
│   └── tracking/   tracker, clock, activity, input, capture, screenshot, jpeg, window-title, platform, sender
├── preload/        bridge between the window and the main process
├── renderer/       screens, components, components/ui
└── shared/         types and constants
```

3.6. Run all checks before a commit:

```bash
pnpm lint && pnpm type-check && pnpm test:run && pnpm build
```

## 4. Release

4.1. `pnpm package` makes the installer for the system you are on. The server addresses of the target environment are written into the app at build time, so users set nothing. Without them the app points at `localhost`:

```bash
LANCEVIA_API_URL=https://api.example.com \
LANCEVIA_ISSUER=https://auth.example.com/realms/lancevia \
LANCEVIA_WEB_URL=https://example.com \
pnpm package
```

4.2. To release a version, set it in `package.json` (the only place it lives), commit, and tag the same number with a `v`:

```bash
pnpm version 0.2.0 --no-git-tag-version
git commit -am "chore: release 0.2.0"
git tag v0.2.0
git push origin HEAD v0.2.0
```

4.3. The tag builds Linux and Windows, then creates one GitHub Release with both files, `SHA256SUMS.txt` and generated notes. Nothing is released if a check fails. A tag with a dash (`v0.2.0-rc.1`) is a pre-release. Older releases stay available, and `releases/latest/download/lancevia-tracker-linux.deb` always points at the newest stable one.

4.4. Set the three server addresses once as repository variables (Settings, Secrets and variables, Actions, Variables) with the names in 3.4.

4.5. Pushes, pull requests and a weekly schedule run the checks and fail on a high-severity vulnerability in the shipped packages.

## 5. Maintenance

5.1. Update dependencies by hand, with tests, at every release or monthly: run `pnpm audit` and `pnpm outdated`, update, run the checks in 3.6, and for `electron`, `uiohook-napi`, `get-windows` or `openid-client` also package and try the `.deb`. For Electron, read its notes and test on Linux X11 and Windows.

5.2. `tar` is forced to version 8 (`overrides`) because every version 7 has high-severity advisories. `@mapbox/node-pre-gyp`, which `get-windows` uses to download its Windows binary, still calls the version 7 API, so it carries a small patch in `patches/`. Remove the patch and the override entry once `node-pre-gyp` supports `tar` 8, and check that `pnpm install` works on Windows.

5.3. GitHub Actions are pinned by commit hash with the version in a comment. To update one, read its release notes, take the hash of the new tag, and watch the CI run.

5.4. Known limitations: only the main screen is captured; time offline for longer than one slot is lost; the Windows installer is unsigned; two moderate advisories (`glob`, `minimatch`) remain in the build tool and are not part of the shipped app.

## 6. Documentation

6.1. The specification is in `docs/specs/time-tracker/`. The sign-in client and the recording permission are specified in the `lancevia-be` repository.
