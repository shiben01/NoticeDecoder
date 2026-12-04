# NoticeDecoder Accessibility Report (WCAG 2.1 AA)

NoticeDecoder is designed for elderly citizens, mobile users, and screen-reader assistive technologies under WCAG 2.1 AA guidelines.

## Implemented Accessibility Features

- **Skip Navigation**: `App.jsx` provides a keyboard-focusable `"Skip to main content"` link targeting `#main-content` (`tabIndex={-1}`).
- **Dynamic Document Language**: `useNoticeAppController.js` synchronizes `<html lang="...">` (`en`, `bn`, `hi`) whenever the user switches UI language so screen readers switch pronunciation profiles accurately.
- **Sequential Heading Hierarchy**: Structure follows strict `<h1>` (`Hero.jsx`) -> `<h2>` (`UploadDropzonePrompt`, `ExplanationCard`, `ChecklistChrome`, `RequiredDocumentsCard`, `ScamReportingCard`, `VerificationModal`) without skipped heading levels.
- **Color Contrast**: Interactive civic action buttons use high-contrast combinations (`bg-sky-700` with `#ffffff` yielding >= 5.9:1 contrast; verified by Axe across both light-accent badges and dark backgrounds).
- **Accessible Icon Buttons**: Pure icon controls use inline SVGs with `aria-hidden="true"` and descriptive accessible labels without `label-content-name-mismatch` conflicts. Decorative background grids carry `aria-hidden="true"`.
- **Keyboard & Focus Management**: Global `:focus-visible` `2px` cyan outline in `client/src/index.css`; `VerificationModal` traps `Tab`/`Shift+Tab` focus and restores prior focus on `Escape`.
- **Reduced Motion**: Both `client/src/index.css` (`@media (prefers-reduced-motion: reduce)`) and `IntroGate.jsx` respect OS reduced-motion preferences.
- **Zero Auto-Play Surprise**: Audio playback starts strictly on explicit user clicks; switching language immediately stops any ongoing readout.

## Verified Automated Audits

- **`vitest-axe`**: Unit accessibility tests pass on `InputCard` and all verdict states (`ComponentsAndA11y.test.jsx`).
- **`@axe-core/playwright`**: Chromium E2E scans pass with **0 serious or critical violations** across Home, Possible Scam, Action Needed, No Action Required, Verification Modal, and `390x844` mobile layout (`e2e/smoke.spec.js`).
- **Lighthouse Accessibility**: Measured **1.00 (100/100)** via `npm run test:lighthouse`.
