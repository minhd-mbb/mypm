/** Bỏ hoa thường và dấu tiếng Việt để so khớp khi tìm. */
export const plainText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // `đ` không tách thành chữ và dấu.
    .replace(/đ/g, 'd');
