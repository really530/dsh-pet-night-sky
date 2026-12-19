export const CSS = `
.nsp-root {
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
  color: var(--dsw-alias-label-primary, #1f2430);
  font-family: inherit;
  -webkit-font-smoothing: antialiased;
}
.nsp-pet {
  position: absolute;
  pointer-events: none;
  touch-action: none;
}
.nsp-motion {
  position: absolute;
  inset: 0;
  animation: nsp-float 5.6s ease-in-out infinite;
  will-change: transform;
}
.nsp-pose {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  will-change: opacity;
}
/* The incoming pose comes up faster than the old one leaves. This keeps the
   combined coverage high mid-swap without losing the old pose's fade-out. */
.nsp-pose-in { animation: nsp-pose-in .24s ease-out both; }
.nsp-pose-out { animation: nsp-pose-out .24s ease-in both; }
.nsp-hit {
  position: absolute;
  inset: 0;
  background: transparent;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: grab;
  outline: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
}
.nsp-pet.is-dragging .nsp-hit,
.nsp-hit:active { cursor: grabbing; }
.nsp-focus-ring {
  position: absolute;
  inset: 7%;
  border: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  border-radius: 32px;
  opacity: 0;
  pointer-events: none;
}
.nsp-hit:focus-visible + .nsp-focus-ring { opacity: .9; }
.nsp-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.nsp-bubble {
  position: absolute;
  max-width: min(260px, 70vw);
  width: max-content;
  padding: 7px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 14px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 5px 18px rgba(24, 32, 64, .14);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  pointer-events: none;
  animation: nsp-bubble-in .18s ease both;
}
.nsp-bubble::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 9px;
  height: 9px;
  margin-left: -5px;
  border-right: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  background: var(--dsw-alias-bg-overlay, #ffffff);
  transform: rotate(45deg);
}
.nsp-menu {
  position: fixed;
  z-index: 12;
  min-width: 184px;
  max-width: min(240px, calc(100vw - 16px));
  padding: 6px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .3));
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 10px 30px rgba(24, 32, 64, .2);
  pointer-events: auto;
  outline: none;
  animation: nsp-menu-in .12s ease both;
}
.nsp-menu button {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}
.nsp-menu button:hover,
.nsp-menu button:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
  outline: none;
}
.nsp-notice {
  position: fixed;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(320px, calc(100vw - 32px));
  padding: 9px 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 5px 18px rgba(24, 32, 64, .12);
  font: inherit;
  font-size: 13px;
  pointer-events: auto;
}
.nsp-notice button {
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 7px;
  padding: 3px 9px;
  background: var(--dsw-alias-button-elevated-fill, transparent);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.nsp-notice button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
}
.nsp-notice button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  outline-offset: 2px;
}
.nsp-reduced .nsp-motion,
.nsp-reduced .nsp-pose-in,
.nsp-reduced .nsp-pose-out,
.nsp-reduced .nsp-bubble,
.nsp-reduced .nsp-menu { animation: none !important; }
.nsp-reduced .nsp-pose-out { display: none; }
.nsp-settings {
  display: grid;
  gap: 12px;
  max-width: 720px;
  color: var(--dsw-alias-label-primary, #1f2430);
  font-size: 14px;
  line-height: 1.5;
}
.nsp-settings-card {
  padding: 4px 16px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(120, 130, 160, .22));
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1, transparent);
}
.nsp-settings-intro {
  margin: 0;
  padding: 12px 0;
  color: var(--dsw-alias-label-secondary, #5d6475);
}
.nsp-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 12px 0;
}
.nsp-settings-row + .nsp-settings-row {
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(120, 130, 160, .22));
}
.nsp-settings-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.nsp-settings-label {
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #1f2430);
}
.nsp-settings-hint {
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-size: 12px;
  line-height: 1.45;
}
.nsp-settings-control {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex: 0 0 auto;
}
.nsp-settings-value {
  min-width: 54px;
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}
.nsp-settings input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary, #667eea);
  cursor: pointer;
}
.nsp-settings input[type="range"] {
  width: 170px;
  max-width: 38vw;
  accent-color: var(--dsw-alias-brand-primary, #667eea);
  cursor: pointer;
}
.nsp-settings input:disabled {
  opacity: .45;
  cursor: default;
}
.nsp-settings input:focus-visible,
.nsp-settings button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  outline-offset: 2px;
}
.nsp-settings-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 4px 0;
}
.nsp-button {
  padding: 6px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 8px;
  background: var(--dsw-alias-button-elevated-fill, transparent);
  color: var(--dsw-alias-label-primary, #1f2430);
  font: inherit;
  cursor: pointer;
}
.nsp-button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
}
.nsp-button:disabled {
  opacity: .5;
  cursor: default;
}
.nsp-desktop-status {
  padding: 0 0 12px;
}
.nsp-settings-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-size: 12px;
}
@keyframes nsp-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes nsp-pose-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes nsp-pose-out {
  from { opacity: 1; }
  to { opacity: var(--nsp-fade-end, .2); }
}
@keyframes nsp-bubble-in {
  from { opacity: 0; transform: translate(-50%, calc(-100% - 2px)); }
  to { opacity: 1; transform: translate(-50%, calc(-100% - 8px)); }
}
@keyframes nsp-menu-in {
  from { opacity: 0; transform: translateY(-3px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .nsp-motion,
  .nsp-pose-in,
  .nsp-pose-out,
  .nsp-bubble,
  .nsp-menu { animation: none !important; }
  .nsp-pose-out { display: none; }
}
@media (max-width: 560px) {
  .nsp-settings-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
  .nsp-settings-control {
    justify-content: flex-start;
    width: 100%;
  }
  .nsp-settings input[type="range"] {
    flex: 1 1 auto;
    width: auto;
    max-width: none;
  }
}
`
