// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

function installLocalStorage() {
  const store = new Map<string, string>();
  const localStorageMock = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });
  return localStorageMock;
}

describe('App smoke', () => {
  beforeEach(() => {
    installLocalStorage();
  });

  it('初始页渲染上传入口', () => {
    render(<App />);
    expect(screen.getByText('刷题记录系统')).toBeTruthy();
    expect(screen.getByText(/点击选择 JSON 试卷文件/)).toBeTruthy();
  });
});
