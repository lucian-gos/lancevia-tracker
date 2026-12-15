# Time Tracker App — Design

> Requirements: `requirements.md`.
> Status: **Step 2 — Design, approved**

---

## 1. Stack

1.1. Electron with `electron-vite`, TypeScript, React for the single window, Vitest.

1.2. `openid-client` for sign-in, `uiohook-napi` for input events, `get-windows` for the active window title. All three run on Windows and Linux X11.

1.3. Platform differences (the Wayland check) stay in one `platform` module.

1.4. `electron-builder` for the Linux package and the Windows installer.

---

## 2. Processes

2.1. The **main** process does all the work: sign-in, API calls, capture, input counting and sending.

2.2. The **renderer** only shows state and sends commands through a small `preload` bridge: get the session, sign in, sign out, list contracts, open the work diary, check support, get the tracking state and latest capture, start, stop, set memo. It listens for two events from the main process: a new capture and a send report.

2.3. Sign-in always asks for the password (`prompt=login`), so a signed-out app does not sign itself in again from the browser session. Sign-out revokes the refresh token and leaves the web session alone.

2.4. The window has a fixed size and a custom title bar with the app icon. After sign-in it has two screens: the contract list with search, and the tracking screen of one contract (session timer, switch, today and week hours, memo, latest capture, link to the work diary). Both show the user's name and Sign out. An account without the `FREELANCER` role in its access token sees only a message that the app is for freelancers, with Sign out. The role is read from the token without checking its signature: this only decides what to show, and the server checks the role on every request.

2.5. Closing the window quits the app. A segment in progress is lost, so the Freelancer turns tracking off first (README).

```text
src/
├── main/
│   ├── auth/       oidc, callback, token-store, session-service
│   ├── api/        client, contracts, uploads
│   └── tracking/   tracker, clock, activity, input, capture, screenshot, jpeg, window-title, platform, sender
├── preload/        bridge
├── renderer/       screens, components, components/ui
└── shared/         types and constants
```

---

## 3. Tracking

3.1. At Start, and at each new slot, a capture moment is picked at random between now and the slot's end.

3.2. At that moment: a screenshot of the primary screen as JPEG, scaled down to fit the upload limit, plus the window title and memo. It is uploaded at once.

3.3. Input events only increase counters and mark which tenth of the slot had input. Key codes are never read.

3.4. When the slot ends, or at Stop, the segment is sent if it has a screenshot.

---

## 4. API

4.1. Through the gateway (`http://localhost:8080` locally):

| Step | Call |
| :--- | :--- |
| Contracts | `GET /api/v1/contracts/my?contractType=HOURLY&status=ACTIVE&q=`, keeping those whose `freelancerId` is the signed-in user |
| Slot length, week hours, limit | `GET /api/v1/contracts/{id}/timesheet` |
| Upload | `POST /api/v1/files/uploads` (`fileName`, `contentType`, `size`, `purpose: WORK_SCREENSHOT`), then `PUT` to the returned URL with its headers, then `POST /api/v1/files/{fileId}/complete` |
| Record | `POST /api/v1/contracts/{id}/time-segments` |

4.2. Server time comes from the `Date` header of API answers (AC12).

4.3. Every API call and the upload to storage gives up after 30 seconds (`REQUEST_TIMEOUT_MS`, AC22).

---

## 5. Errors

| Answer | App |
| :--- | :--- |
| `HOURLY_LIMIT_EXCEEDED`, `CONTRACT_NOT_ACTIVE` | stops and shows why |
| `TIME_SEGMENT_SLOT_TAKEN`, `TIME_SEGMENT_SLOT_CLOSED` | drops the segment and shows it |
| `CONTRACT_NOT_FOUND` | stops and shows why |
| `401` | refreshes the token once, then asks to sign in |
| The session ended (the refresh token is no longer accepted) | stops, shows "sign in again" and returns to the sign-in screen |
| network, `5xx`, `408`, `429`, no answer within 30 seconds | retries every 15 seconds until the following slot ends |

---

## 6. Packaging and release

6.1. `electron-builder.yml` builds `lancevia-tracker-linux.deb` and `lancevia-tracker-windows.exe`. The names are fixed so that `releases/latest/download/<name>` always points at the newest release.

6.2. The server addresses `LANCEVIA_ISSUER`, `LANCEVIA_API_URL` and `LANCEVIA_WEB_URL` are written into the main-process code at build time (`define` in `electron.vite.config.mts`). Unset ones keep the local defaults, and `pnpm dev` still reads the environment. An address change needs a new build.

6.3. `uiohook-napi` and `get-windows` ship prebuilt binaries, so the native rebuild is off and both stay outside the `asar` archive. Packages used only by the window are development dependencies because the window code is already bundled. The `.deb` sets the sandbox helper up itself and depends on `x11-utils`, because on Linux `get-windows` runs `xprop` and `xwininfo` to read the window title.

6.4. `verify.yml` (audit of the shipped packages, lint, type check, tests, build) is shared. `ci.yml` calls it on every push to the main branch, every pull request and once a week. `release.yml` runs on a `v*` tag: the tag must equal the version in `package.json`, which is the only place the version lives. It then calls `verify.yml`, packages on Ubuntu and on Windows with the addresses from repository variables and `--publish never`, and a last job adds `SHA256SUMS.txt` and creates one Release with generated notes. A tag with a dash is a pre-release. If any job fails, no Release is created. The Windows installer is unsigned.

6.5. Dependencies are updated by hand, with tests, at every release or at least monthly (no update bot). `tar` is forced to 8.0.2 or newer with a pnpm override, because `get-windows` pulls in an old one through `@mapbox/node-pre-gyp`, which is also loaded at run time on Windows. GitHub Actions are pinned by commit hash, with the version in a comment.

---

## 7. Tests

7.1. Vitest on the parts without Electron: slot and capture moment, activity tenths, send and retry rules, server clock.

7.2. Timeouts have tests with a short limit and a call that never answers.

7.3. By hand on each platform available, Linux X11 first: sign in, track two slots, see them in the web work diary. The packaged app is installed and run the same way.
