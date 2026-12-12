/** Dữ liệu mẫu cho test database: như `createSeed`, có sẵn rank đúng như sau khi nạp và đọc lại. */
import { createSeed } from '../../src/modules/projects/domain/seed';
import type { Items } from '../../src/modules/projects/domain/types';

export const rankedSeed = (): Items =>
  Object.fromEntries(Object.values(createSeed()).map((item, rank) => [item.id, { ...item, rank }]));
