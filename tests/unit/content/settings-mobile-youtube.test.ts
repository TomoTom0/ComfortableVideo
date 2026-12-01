/**
 * @vitest-environment-options { "url": "https://m.youtube.com/watch?v=mobile-youtube-test" }
 */
import { describe, it, expect, beforeAll } from 'vitest';

// m.youtube.com でもサイト別設定の YouTube 判定が効くことの検証。
// manifest は m.youtube.com へ注入するが、判定が効かないと enableAllSites 扱いになる。
(globalThis as any).__setMockStorage({
  enableYoutube: false,
  enableAllSites: true,
});

beforeAll(async () => {
  await import('../../../src/content');
});

function hook<T>(name: string): T {
  return (window as any)[name] as T;
}

describe('m.youtube.com のサイト別設定ゲーティング', () => {
  it('enableYoutube=false なら enableAllSites=true でも有効化されない', async () => {
    await hook<() => Promise<void>>('__loadSettings')();
    const video = document.createElement('video');
    Object.defineProperty(video, 'videoWidth', { value: 1280, configurable: true });
    Object.defineProperty(video, 'videoHeight', { value: 720, configurable: true });
    document.body.appendChild(video);

    hook<() => void>('__enableComfortMode')();
    expect(hook<() => boolean>('__getIsComfortModeActive')()).toBe(false);

    video.remove();
  });

  it('enableYoutube=true なら enableAllSites=false でも有効化される', async () => {
    (globalThis as any).__setMockStorage({
      enableYoutube: true,
      enableAllSites: false,
    });
    await hook<() => Promise<void>>('__loadSettings')();
    const video = document.createElement('video');
    Object.defineProperty(video, 'videoWidth', { value: 1280, configurable: true });
    Object.defineProperty(video, 'videoHeight', { value: 720, configurable: true });
    document.body.appendChild(video);

    hook<() => void>('__enableComfortMode')();
    expect(hook<() => boolean>('__getIsComfortModeActive')()).toBe(true);

    hook<() => void>('__disableComfortModeByUser')();
    video.remove();
  });
});
