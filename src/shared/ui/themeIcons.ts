import { Moon, MoonStar, Newspaper, Sun } from 'lucide-react';
import type { ThemeId } from '../theme';

export const THEME_ICONS = { light: Sun, dark: Moon, tokyo: MoonStar, grey: Newspaper } satisfies Record<ThemeId, unknown>;
