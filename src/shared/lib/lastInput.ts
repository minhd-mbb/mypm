/** Lần thao tác gần nhất là bàn phím hay con trỏ: để biết có nên chuyển focus vào khung vừa mở. */
let keyboard = false;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => (keyboard = true), true);
  document.addEventListener('pointerdown', () => (keyboard = false), true);
}

export const usedKeyboard = () => keyboard;
