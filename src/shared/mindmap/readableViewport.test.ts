import { describe, expect, it } from 'vitest';
import { MIN_READABLE_ZOOM, readableViewport } from './readableViewport';

const node = (x: number, y: number) => ({ position: { x, y } });
const NODE = { width: 240, height: 64 };
const BOX = { width: 960, height: 600 };

describe('khung nhìn đọc được của mindmap', () => {
  it('cây nhỏ: giữ cỡ thật và nằm giữa khung', () => {
    // Rộng 550, cao 64.
    expect(readableViewport([node(0, 0), node(310, 0)], BOX, NODE)).toEqual({ x: 205, y: 268, zoom: 1 });
  });

  it('cây vừa khung khi thu nhẹ: thu vừa đủ', () => {
    // Rộng 1000, khung còn 912 sau lề: zoom 0.912.
    const view = readableViewport([node(0, 0), node(760, 0)], BOX, NODE)!;
    expect(view.zoom).toBeCloseTo(0.912);
    expect(view.x).toBeCloseTo(24);
  });

  it('cây rộng hơn khung: không thu nhỏ quá mức đọc được, canh trái để thấy gốc', () => {
    const view = readableViewport([node(0, 0), node(310, 0), node(1860, 0)], BOX, NODE)!;
    expect(view.zoom).toBe(MIN_READABLE_ZOOM);
    expect(view.x).toBe(24);
  });

  it('cây cao hơn khung: đưa gốc vào giữa theo chiều dọc, dù gốc lệch khỏi giữa cây', () => {
    // Gốc (cột trái nhất) ở y = 1500, cây cao từ 0 tới 2064.
    const view = readableViewport([node(310, 0), node(310, 1400), node(310, 2000), node(0, 1500)], BOX, NODE)!;
    expect(view.y).toBeCloseTo(600 / 2 - (1500 + 32) * view.zoom);
  });

  it('cây quá lớn, quanh gốc không thấy nút con nào: trả null để xem toàn cảnh, không để khung gần như trống', () => {
    expect(readableViewport([node(310, 0), node(310, 10000), node(0, 5000)], BOX, NODE)).toBeNull();
  });
});
