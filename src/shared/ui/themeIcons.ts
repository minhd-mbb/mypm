import { Coffee, Moon, Newspaper, Sun } from './icons';
import type { ThemeId } from '../theme';

export const THEME_ICONS = { light: Sun, dark: Moon, tokyo: Coffee, grey: Newspaper } satisfies Record<ThemeId, unknown>;
