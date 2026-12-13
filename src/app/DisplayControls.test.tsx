import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDisplay, ZOOM_LEVELS } from '../shared/lib/display';
import { DisplayControls } from './DisplayControls';

const button = (name: string) => screen.getByRole('button', { name });
const zoom = () => document.documentElement.style.getPropertyValue('zoom');
let element: Element | null = null;
const request = vi.fn(async () => {
  element = document.documentElement;
  document.dispatchEvent(new Event('fullscreenchange'));
});
const exit = vi.fn(async () => {
  element = null;
  document.dispatchEvent(new Event('fullscreenchange'));
});

beforeEach(() => {
  element = null;
  request.mockClear();
  exit.mockClear();
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => element });
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
  document.documentElement.requestFullscreen = request;
  document.exitFullscreen = exit;
  useDisplay.setState({ zoom: 1, fullscreen: false });
});
afterEach(() => document.documentElement.style.removeProperty('zoom'));

describe('zoom và toàn màn hình', () => {
  it('phóng to, thu nhỏ theo mức, về 100%, và được nhớ', () => {
    render(<DisplayControls layout="rail" />);
    fireEvent.click(button('Phóng to'));
    expect(zoom()).toBe('1.1');
    fireEvent.click(button('Phóng to'));
    fireEvent.click(button('Phóng to'));
    fireEvent.click(button('Phóng to'));
    expect(zoom()).toBe(String(ZOOM_LEVELS.at(-1)));
    expect(button('Phóng to')).toBeDisabled();
    fireEvent.click(button('Về cỡ 100%'));
    expect(zoom()).toBe('1');
    fireEvent.click(button('Thu nhỏ'));
    expect(zoom()).toBe('0.9');
    expect(JSON.parse(localStorage.getItem('mypm-display')!).state.zoom).toBe(0.9);
  });

  it('bật tắt toàn màn hình; thoát bằng Esc cũng được ghi nhận', async () => {
    render(<DisplayControls layout="rail" />);
    await act(async () => fireEvent.click(button('Toàn màn hình')));
    expect(request).toHaveBeenCalledTimes(1);
    expect(useDisplay.getState().fullscreen).toBe(true);
    await act(async () => exit());
    expect(useDisplay.getState().fullscreen).toBe(false);
    expect(button('Toàn màn hình')).toBeInTheDocument();
  });

  it('lần trước đang toàn màn hình thì bật lại ở cú bấm đầu tiên, một lần', async () => {
    useDisplay.setState({ fullscreen: true });
    render(<DisplayControls layout="rail" />);
    expect(request).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(document.body));
    await act(async () => fireEvent.click(document.body));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('giá trị đã lưu sai thì về mặc định', async () => {
    localStorage.setItem('mypm-display', '{"state":{"zoom":9,"fullscreen":"co"},"version":0}');
    await useDisplay.persist.rehydrate();
    expect(useDisplay.getState()).toMatchObject({ zoom: 1, fullscreen: false });
  });
});
