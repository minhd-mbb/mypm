# Kế hoạch: hai theme mới và hiệu ứng Mindmap

Spec: `docs/superpowers/specs/2026-12-12-themes-mindmap-motion-design.md`. Thực thi trong phiên, TDD, không commit.

## Review Focus

- Lựa chọn cũ `{dark}` trong localStorage hoặc giá trị lạ: không mất lựa chọn, không lỗi.
- Bấm liên tiếp khi đang chuyển động: không kẹt node mờ hay node thừa.
- "Mở đến" và bộ lọc canh khung theo vị trí cuối, không theo vị trí đang chuyển động.
- Node đang đóng không bấm được.
- Lịch và Mindmap (thư viện ngoài) đổi màu theo theme mới.

## Task 1: theme

- `src/shared/theme.ts`: `ThemeId = 'light'|'dark'|'tokyo'|'grey'`, `THEMES: {id,label,dark}[]`, `nextTheme(id)`,
  store `{theme, setTheme}`, `useIsDark()`. Test `theme.test.ts`.
- `ModuleFrame.tsx`, `SettingsModule.tsx`, `App.tsx` (`data-theme`, lớp `dark`), `MindmapView.tsx`.
- `tokens.css`: hai khối `:root[data-theme=…]`; `index.css`: biến FullCalendar, React Flow. Test tương phản
  `themeContrast.test.ts`.

## Task 2: Mindmap

- `views/mindmapMotion.ts`: `planMotion(prev, next, prevEdges, nextEdges) → {moved, at(t), leaving}`. Test riêng.
- `views/useMindmapMotion.ts`: giữ nút, đường nối đang vẽ; chạy `requestAnimationFrame` 400ms.
- `MindmapView.tsx`: bấm node thì `toggle`; canh khung sau khi hết chuyển động. Sửa test.
