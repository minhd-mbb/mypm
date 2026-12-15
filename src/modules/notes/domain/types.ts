/** Kiểu và giới hạn của Notes. Server dùng chung nên chỉ chứa mã thuần. */
import type { RichDoc } from './content';

export interface Folder {
  id: string;
  /** `null`: nằm ở gốc Notes. */
  parentId: string | null;
  name: string;
  /** Số note nằm trực tiếp trong folder. */
  noteCount: number;
}

export interface NoteSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export interface NoteDoc {
  title: string;
  content: RichDoc;
  folderId: string | null;
  version: number;
}

/** Số cấp folder dưới gốc Notes. */
export const MAX_DEPTH = 3;
export const MAX_FOLDERS = 200;
export const MAX_NOTES = 1000;
export const MAX_CONTENT_BYTES = 200_000;
/** Thân request ghi: nội dung cộng tiêu đề và phần bọc ngoài. */
export const MAX_BODY_BYTES = 250_000;
export const MAX_TITLE = 200;
export const MAX_FOLDER_NAME = 100;

/** PostgreSQL không lưu được ký tự NUL. */
const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max && !value.includes('\u0000');

export const isFolderName = (value: unknown): value is string => isText(value, MAX_FOLDER_NAME) && value.trim() !== '';
/** Tiêu đề note được để trống. */
export const isTitle = (value: unknown): value is string => isText(value, MAX_TITLE);
