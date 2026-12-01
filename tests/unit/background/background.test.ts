import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';

// background.ts のテスト。import で登録されたリスナをモックの呼び出し記録から取り出して検証する。
async function flush(): Promise<void> {
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
  await Promise.resolve();
}

function lastListener(addListenerMock: any): (...args: any[]) => unknown {
  const calls = addListenerMock.mock.calls;
  return calls[calls.length - 1][0];
}

function createdIds(): string[] {
  const create = (globalThis as any).chrome.contextMenus.create as any;
  return create.mock.calls.map((c: unknown[]) => (c[0] as { id: string }).id);
}

let onInstalledListener: (...args: any[]) => unknown;
let onMessageListener: (...args: any[]) => unknown;

beforeAll(async () => {
  await import('../../../src/background');
  const chromeMock = (globalThis as any).chrome;
  onInstalledListener = lastListener(chromeMock.runtime.onInstalled.addListener);
  onMessageListener = lastListener(chromeMock.runtime.onMessage.addListener);
});

beforeEach(() => {
  vi.clearAllMocks();
  (globalThis as any).__setMockStorage({});
});

describe('コンテキストメニューの作成', () => {
  it('onInstalled で既定（両方有効）のメニューが2件作成される', async () => {
    onInstalledListener();
    await flush();
    expect((globalThis as any).chrome.contextMenus.removeAll).toHaveBeenCalled();
    expect(createdIds()).toEqual(['comfort-mode-toggle', 'comfort-mode-video-toggle']);
  });

  it('showContextMenu / showVideoContextMenu が無効だとメニューは作成されない', async () => {
    (globalThis as any).__setMockStorage({ showContextMenu: false, showVideoContextMenu: false });
    onInstalledListener();
    await flush();
    expect(createdIds()).toEqual([]);
  });

  it('showVideoContextMenu だけ無効だと全体向けメニューのみ作成される', async () => {
    (globalThis as any).__setMockStorage({ showContextMenu: true, showVideoContextMenu: false });
    onInstalledListener();
    await flush();
    expect(createdIds()).toEqual(['comfort-mode-toggle']);
  });

  it('updateContextMenus メッセージで現在の設定に従って作り直される', async () => {
    (globalThis as any).__setMockStorage({ showContextMenu: false, showVideoContextMenu: true });
    const sendResponse = vi.fn();
    onMessageListener({ action: 'updateContextMenus' }, {}, sendResponse);
    await flush();
    expect(sendResponse).toHaveBeenCalledWith({ success: true });
    expect(createdIds()).toEqual(['comfort-mode-video-toggle']);
  });

  it('無関係なメッセージではメニューは作り直されない', async () => {
    const sendResponse = vi.fn();
    onMessageListener({ action: 'somethingElse' }, {}, sendResponse);
    await flush();
    expect(sendResponse).not.toHaveBeenCalled();
    expect(createdIds()).toEqual([]);
  });
});
