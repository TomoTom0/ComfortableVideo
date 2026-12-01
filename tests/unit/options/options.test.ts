import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// options.ts のテスト。DOM と chrome モックを import 前に用意し、
// DOMContentLoaded で初期化が走る実ページと同じ経路で検証する。
const TEST_VERSION = '9.9.9';

function buildDOM(): void {
  document.body.innerHTML = `
    <p class="version" data-i18n="version">Comfortable Video</p>
    <input type="range" id="hoverTime" min="500" max="5000" step="250" value="2000"><span id="hoverTimeValue"></span>
    <input type="range" id="disableTime" min="1000" max="10000" step="500" value="3000"><span id="disableTimeValue"></span>
    <input type="checkbox" id="showInlineButton">
    <input type="checkbox" id="pausedControlsEnabled">
    <input type="checkbox" id="showContextMenu">
    <input type="checkbox" id="showVideoContextMenu">
    <input type="checkbox" id="enableYoutube">
    <input type="checkbox" id="enablePrimeVideo">
    <input type="checkbox" id="enableTTFC">
    <input type="checkbox" id="enableAllSites">
    <input type="range" id="exitButtonOpacity" min="10" max="80" step="10" value="20"><span id="exitButtonOpacityValue"></span>
    <button id="saveButton"></button>
    <button id="resetButton"></button>
  `;
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
  await Promise.resolve();
}

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

beforeAll(async () => {
  buildDOM();
  const chromeMock = (globalThis as any).chrome;
  chromeMock.i18n.getMessage.mockImplementation((key: string, substitution?: string) => {
    if (key === 'version') return substitution ? `Comfortable Video v${substitution}` : 'Comfortable Video';
    if (key === 'secondsUnit') return '秒';
    if (key === 'percentUnit') return '%';
    return key;
  });
  chromeMock.runtime.getManifest.mockReturnValue({ version: TEST_VERSION });
  (globalThis as any).__setMockStorage({
    hoverDetectionTime: 4500,
    controlsDisableTime: 9000,
    showInlineButton: false,
    enableYoutube: false,
    exitButtonOpacity: 70,
  });
  await import('../../../src/options');
  document.dispatchEvent(new Event('DOMContentLoaded'));
  await flush();
});

describe('オプションページ', () => {
  it('起動時に storage の設定がフォームへ反映される', () => {
    expect(el<HTMLInputElement>('hoverTime').value).toBe('4500');
    expect(el('hoverTimeValue').textContent).toBe('4.5秒');
    expect(el<HTMLInputElement>('disableTime').value).toBe('9000');
    expect(el<HTMLInputElement>('showInlineButton').checked).toBe(false);
    expect(el<HTMLInputElement>('enableYoutube').checked).toBe(false);
    expect(el<HTMLInputElement>('exitButtonOpacity').value).toBe('70');
    expect(el('exitButtonOpacityValue').textContent).toBe('70%');
  });

  it('フッターの版数は manifest の版数で表示される', () => {
    const versionEl = document.querySelector('.version');
    expect(versionEl?.textContent).toBe(`Comfortable Video v${TEST_VERSION}`);
    // options.ts が getMessage へ manifest の版数を第2引数として渡す契約もあわせて確認する
    const getMessage = (globalThis as any).chrome.i18n.getMessage as any;
    const versionCalls = getMessage.mock.calls.filter((c: unknown[]) => c[0] === 'version');
    expect(versionCalls.length).toBeGreaterThan(0);
    expect(versionCalls[0][1]).toBe(TEST_VERSION);
  });

  it('locales の version メッセージは $VERSION$ プレースホルダ（$1）で定義されている', () => {
    // モックではなく実ファイルを検証し、プレースホルダ定義の破損を検出できるようにする
    for (const lang of ['ja', 'en', 'zh']) {
      const messages = JSON.parse(readFileSync(resolve(process.cwd(), `public/_locales/${lang}/messages.json`), 'utf-8'));
      expect(messages.version.message).toBe('Comfortable Video $VERSION$');
      expect(messages.version.placeholders.version.content).toBe('$1');
    }
  });

  it('保存すると storage へ書き込まれ updateContextMenus が送信される', async () => {
    el<HTMLInputElement>('hoverTime').value = '1000';
    el<HTMLInputElement>('enableYoutube').checked = true;
    el<HTMLButtonElement>('saveButton').click();
    await flush();
    const stored = (globalThis as any).__getMockStorage();
    expect(stored.hoverDetectionTime).toBe(1000);
    expect(stored.enableYoutube).toBe(true);
    const sendMessage = (globalThis as any).chrome.runtime.sendMessage as any;
    const calls = sendMessage.mock.calls.map((c: unknown[]) => c[0] as { action?: string });
    expect(calls.some((m) => m?.action === 'updateContextMenus')).toBe(true);
  });

  it('リセット（確認ダイアログで承認）するとデフォルト設定に戻る', async () => {
    el<HTMLButtonElement>('resetButton').click();
    await flush();
    const confirmButton = document.querySelector('.confirm-dialog-button-confirm') as HTMLButtonElement | null;
    expect(confirmButton).not.toBeNull();
    confirmButton!.click();
    await flush();
    const stored = (globalThis as any).__getMockStorage();
    expect(stored.hoverDetectionTime).toBe(2000);
    expect(stored.controlsDisableTime).toBe(3000);
    expect(stored.enableYoutube).toBe(true);
    expect(stored.exitButtonOpacity).toBe(20);
    expect(el<HTMLInputElement>('hoverTime').value).toBe('2000');
  });
});
