/** Chữ đang gõ trong biểu đồ phải vào note khi lưu, dùng vùng vẽ thật (không giả lập như `NoteEditor.test.tsx`). */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { emptyDiagram } from '../domain/diagram';
import { addText } from '../domain/diagramOps';
import NotesModule from '../NotesModule';

let api: FakeApi;

beforeAll(() => {
  const rect = () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  Range.prototype.getBoundingClientRect = rect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as DOMRectList;
  document.elementFromPoint = () => null;
});

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('DOMMatrixReadOnly', class { m22 = 1; });
  api = resetStore();
  const data = addText(emptyDiagram(), { x: 200, y: 100 })!.diagram;
  api.notes = {
    n1: {
      title: 'Một',
      content: { type: 'doc', content: [{ type: 'diagram', attrs: { data } }, { type: 'paragraph' }] },
      folderId: null,
      version: 1,
      updatedAt: '2026-12-16T00:00:00.000Z',
    },
  };
});
afterEach(() => vi.unstubAllGlobals());

const typeInTextBox = async (value: string) => {
  render(
    <MemoryRouter initialEntries={['/notes?note=n1']}>
      <Routes>
        <Route path="/notes/*" element={<NotesModule />} />
      </Routes>
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Sửa biểu đồ' }));
  fireEvent.doubleClick(await screen.findByText('Nhập chữ'));
  const box = await screen.findByLabelText('Chữ trong textbox');
  fireEvent.change(box, { target: { value } });
};

describe('chữ đang gõ trong biểu đồ', () => {
  it('Ctrl+S khi đang gõ thì lưu cả chữ đang gõ', async () => {
    await typeInTextBox('chữ mới');
    fireEvent.keyDown(screen.getByLabelText('Chữ trong textbox'), { key: 's', ctrlKey: true });
    await waitFor(() => expect(JSON.stringify(api.notes.n1.content)).toContain('chữ mới'));
  });
});
