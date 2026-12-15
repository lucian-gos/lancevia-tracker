# Time Tracker App — Requirements

> Repository: `lancevia-tracker`. The sign-in client and recording permission are specified in `lancevia-be`, `docs/specs/time-tracker/`.
> Status: **Step 1 — Requirements, approved**

---

## 1. Goal

1.1. Let a hired Freelancer record time on an hourly contract from their computer, with the evidence the Client reviews on the web.

---

## 2. Context

2.1. The web app shows recorded time and cannot create it.

2.2. The backend accepts one segment per slot (10 minutes by default), only for the current slot or the one just ended.

2.3. Electron and TypeScript, for Windows 10 or newer and Linux with an X11 session (Ubuntu 22.04 or newer, Debian 12 or newer).

---

## 3. User Stories

3.1. As a **Freelancer**, I want to sign in through my browser so that the app never sees my password.

3.2. As a **Freelancer**, I want to start and stop tracking on a chosen contract so that only my work time is recorded.

3.3. As a **Freelancer**, I want to add a memo so that my Client knows what I worked on.

3.4. As a **Client**, I want screenshots and activity with the recorded time so that I can check what I pay for.

---

## 4. Terms

4.1. **Slot:** a fixed period of the clock (00, 10, 20, ...), of the length the backend states.

4.2. **Segment:** what the app sends for one slot.

---

## 5. Acceptance Criteria

### 5.1. Sign-in

- **AC1 — Browser sign-in:** sign-in happens in the system browser (authorization code with PKCE, loopback redirect).
- **AC2 — Token storage:** the refresh token is encrypted with the operating system's key store. Without a key store it is not saved, and the next start asks to sign in again.
- **AC3 — Sign out:** signing out ends the session at Keycloak and removes the saved token.
- **AC25 — Freelancers only:** when the signed-in account does not have the `FREELANCER` role, the app says it is for freelancers and offers only Sign out. The server refuses such an account anyway.

### 5.2. Tracking

- **AC4 — Contract:** the Freelancer searches and picks one of their active hourly contracts, and sees this week's hours and the weekly limit of each.
- **AC5 — Start and Stop:** nothing is captured or counted outside Start and Stop. While tracking, the app shows that it is recording.
- **AC6 — Screenshot:** one per slot, at a random moment of the tracked part of the slot, within the upload size limit.
- **AC7 — Activity:** key, click and scroll totals, and how many of the slot's 10 equal parts had input. What was typed is never read or stored.
- **AC8 — Window and memo:** the title of the active window at the screenshot, and the memo current at that moment.
- **AC20 — Tracking screen:** it shows the current session, today's and this week's time (UTC), the latest screenshot and a link to the web work diary.
- **AC21 — One at a time:** only one contract is tracked at a time, and only one instance of the app runs.

### 5.3. Sending

- **AC9 — After the slot:** a segment is sent when its slot ends, or at Stop. A slot without a screenshot is not sent.
- **AC10 — Retry:** a failed upload or send is retried until the following slot ends. After that the segment is dropped and the Freelancer is told.
- **AC11 — Refusals:** tracking stops with the reason when the weekly limit is reached, the contract is no longer active or not available, or the session has ended (the Freelancer is asked to sign in again).
- **AC12 — Server time:** slots and capture times follow the server's clock, so a wrong local clock does not lose time.
- **AC22 — No answer:** a call to the API or to the file storage that gets no answer within 30 seconds counts as a network failure and is retried as in AC10.

### 5.4. Security

- **AC13 — Sandbox:** the window has no Node access (context isolation and sandbox on) and loads only files shipped with the app.
- **AC14 — Tokens:** the access token stays in memory. No token is written to a log or shown in the window.
- **AC15 — Sign-in callback:** the loopback listener accepts one answer with the matching `state`, then closes.
- **AC16 — Screenshots:** screenshots are kept in memory only. Once sent or dropped, only the latest one stays, for display, until sign-out or exit.
- **AC17 — Transport:** the server addresses come from the app's configuration and use HTTPS, except on the local computer.

### 5.5. Packaging

- **AC23 — Release:** pushing a version tag builds a Linux package (`lancevia-tracker-linux.deb`) and a Windows installer (`lancevia-tracker-windows.exe`) with fixed file names, and attaches both, with a checksum file and generated notes, to one GitHub Release. The tag must equal the version in `package.json`, lint, type check, tests and build must pass first, and any failure creates no Release. A tag with a dash is a pre-release and does not become the latest. The server addresses are set at build time, so the user sets nothing. Without them the app points at the local computer.
- **AC24 — Continuous check:** every push to the main branch, every pull request and a weekly schedule run lint, type check, tests and build, and fail on a known high-severity vulnerability in the packages shipped in the app.

### 5.6. Quality

- **AC18 — Platforms:** tracking works on Windows and Linux X11. On Wayland the app says so and does not start tracking.
- **AC19 — Gates:** lint, type check and tests pass.

---

## 6. Out of Scope

6.1. Code signing and automatic updates.

6.2. macOS and Wayland.

6.3. Viewing or deleting recorded time in the app (the web does this).

6.4. Keeping unsent segments after the app is closed, manual time and idle pop-ups.

---

## 7. Known Limitations

7.1. Time offline for longer than one slot is lost.

7.2. A slot counts as its full length even when tracking covered only part of it; its activity shows the difference.

7.3. A modified app or a script can send forged data for the slot being worked.

7.4. A screenshot can show private content. The Freelancer can delete it on the web before the week locks.

7.5. Only Linux can be run by hand here. Windows counts as supported once its installer is checked on such a computer. The Windows installer is not signed, so Windows SmartScreen shows a warning.

7.6. Closing the window while tracking loses the segment in progress, so tracking is turned off first.

7.7. Two moderate advisories (`glob`, `minimatch`) remain in the build tool `electron-builder`. They are not part of the shipped app and wait for an `electron-builder` update.

7.8. Malware running under the Freelancer's own account can read the saved token and the screen.
