# MyPM Design System – Premium Productivity

## 1. Product-specific design direction

Premium Productivity: refined, calm, content-first and efficient for frequent operational use.

Do not interpret Premium as:
- removing visible boundaries,
- hiding frequently used actions,
- using pale low-contrast surfaces,
- replacing familiar controls with decorative patterns,
- forcing all modules into a generic dashboard layout.

## 2. Existing system is the source of truth

Current architecture identified by audit:
- React 19, TypeScript strict, Vite.
- Tailwind CSS v4 and Radix UI.
- Phosphor icon family.
- `src/shared/styles/tokens.css`.
- `src/shared/theme.ts` with four themes.
- Shared components in `src/shared/ui/`.
- `ModuleFrame` and module-specific layouts.

Before adding tokens or components:
1. Inspect existing definitions.
2. Map current names and values.
3. Extend existing conventions.
4. Avoid duplicate tokens and parallel component systems.

## 3. Theme policy

Keep all four themes:
- Sáng.
- Tối.
- Pastel Brown (`tokyo`).
- Grey Paper (`grey`).

Light and Dark are the primary design references, but all four must remain readable and functionally complete.

Every new semantic token must have a value in all four themes. Do not use raw Tailwind palette classes for theme-sensitive UI.

## 4. Surface hierarchy

Use a small number of semantic layers:
- page/canvas,
- navigation/sidebar,
- content surface,
- subtle surface,
- overlay surface.

Use surface differentiation and borders together. Do not remove borders simply to make the UI look more premium. Dense data views need clear row, column and panel boundaries.

## 5. Typography

- Use existing font first.
- Keep current visual identity unless a font migration is separately approved.
- Avoid text below 11px; metadata should generally be 12px or larger.
- Maintain readable line height and clear hierarchy.
- Use truncation with ellipsis, not clipping in the middle of a word.
- Long prose may have a constrained reading width; tables, charts, canvases and editors with structured content may expand.

## 6. Controls

### Buttons
Preserve current pill form and uppercase convention during initial rollout because this is an existing product decision. Improve hierarchy through variants and usage:
- Primary: only the dominant action in a local context.
- Secondary/neutral: common supporting action.
- Ghost: low-emphasis contextual action.
- Destructive: explicit danger styling and confirmation where needed.
- Icon-only: accessible name and tooltip where useful.

Do not make every button primary. Do not change casing globally without approval.

### Inputs
- Clear visible border in all themes.
- Clear focus-visible ring.
- Consistent height, padding and label treatment.
- Error state includes text/icon, not color alone.
- Reuse current `DateInput` and preserve its commit behavior.

### Tooltips
Use the existing Tooltip component for supplemental help. Do not put essential instructions only in tooltips. Do not add tooltips to every control.

### Tables and lists
- Preserve task-specific interaction patterns.
- Use consistent typography, tokenized surfaces, focus and selection.
- Keep common keyboard shortcuts.
- Do not merge Gantt, spreadsheet, list and report tables into one generic DataTable.

### Drawers
Standardize footer placement only if it does not alter action order, keyboard behavior, permission visibility or destructive confirmations.

## 7. Layout

- Module-specific layouts are allowed and expected.
- Shared consistency comes from tokens, typography, components and interaction conventions.
- Do not collapse frequently used toolbar actions into menus on desktop solely to reduce visual density.
- On narrow screens, use progressive disclosure where appropriate, but retain discoverability and keyboard/touch alternatives.
- Resize handles and panel widths must preserve current user preferences.

## 8. Accessibility and contrast

- Aim for WCAG 2.2 AA.
- Normal text: 4.5:1.
- Large text: 3:1.
- Meaningful component boundaries and focus indicators: 3:1 where applicable.
- Status must not be communicated by color alone.
- Keyboard and touch users must have equivalent access to essential actions.

## 9. Motion and decoration

Use restrained transitions only when they communicate state. Avoid decorative animation, gratuitous gradients and unnecessary blur. Preserve reduced-motion support.

## 10. Acceptance

A component is ready when:
- semantic tokens are used,
- all four themes are checked,
- keyboard and focus states work,
- text and component contrast are verified,
- responsive behavior is intentional,
- existing workflow semantics are preserved,
- no unnecessary dependency or abstraction is introduced.
