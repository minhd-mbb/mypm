import { describe, expect, it } from 'vitest';
import { keepMeasured, planMotion, type Placed } from './mindmapMotion';

const node = (id: string, x: number, y: number): Placed => ({ id, position: { x, y } });
const edge = (source: string, target: string) => ({ id: `${source}>${target}`, source, target });
const closed = [node('a', 0, 100)];
const open = [node('b', 300, 0), node('a', 0, 0)];
const links = [edge('a', 'b')];
const get = (nodes: ReturnType<ReturnType<typeof planMotion<Placed>>['at']>, id: string) => nodes.find((n) => n.id === id)!;

describe('chuyển động Mindmap', () => {
  it('node mới đi ra từ node cha và rõ dần, node cha dịch dần', () => {
    const plan = planMotion(closed, open, [], links);
    expect(plan.moved).toBe(true);
    expect(get(plan.at(0), 'b')).toMatchObject({ position: { x: 0, y: 100 }, style: { opacity: 0 } });
    expect(get(plan.at(0.5), 'b')).toMatchObject({ position: { x: 150, y: 50 }, style: { opacity: 0.5 } });
    expect(get(plan.at(0.5), 'a').position).toEqual({ x: 0, y: 50 });
    expect(plan.leaving).toEqual([]);
  });

  it('node đóng thu về node cha, mờ dần, giữ đường nối và không bấm được', () => {
    const plan = planMotion(open, closed, links, []);
    expect(get(plan.at(0.5), 'b')).toMatchObject({
      position: { x: 150, y: 50 },
      style: { opacity: 0.5, pointerEvents: 'none' },
    });
    expect(plan.leaving).toEqual(links);
  });

  it('cháu đóng cùng lúc thu về tổ tiên còn hiện', () => {
    const plan = planMotion([...open, node('c', 600, 0)], closed, [...links, edge('b', 'c')], []);
    expect(get(plan.at(1), 'c').position).toEqual({ x: 0, y: 100 });
  });

  it('đổi giữa chừng thì đi tiếp từ chỗ đang đứng', () => {
    const half = planMotion(open, closed, links, []).at(0.5);
    const back = planMotion(half, open, links, links);
    expect(get(back.at(0), 'b')).toMatchObject({ position: { x: 150, y: 50 }, style: { opacity: 0.5 } });
    expect(get(back.at(1), 'b').style).toMatchObject({ opacity: 1 });
  });

  it('không đổi vị trí, không thêm bớt thì không chuyển động', () => {
    expect(planMotion(open, open, links, links).moved).toBe(false);
  });

  // Mất `measured` thì React Flow không vẽ được đường nối.
  it('giữ kích thước đã đo của node khi thay bằng khung hình mới', () => {
    const measured = { width: 240, height: 64 };
    const current: Placed[] = [{ ...node('a', 0, 0), measured }];
    const [a, b] = keepMeasured(open.slice().reverse(), current);
    expect(a.measured).toEqual(measured);
    expect(b.measured).toBeUndefined();
  });
});
