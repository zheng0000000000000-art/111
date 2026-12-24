import { decodeSave, encodeSave, type SaveFile } from './core/save.ts';

export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const SAVE_KEY = 'isekai-vote:save';
export const BROKEN_KEY = 'isekai-vote:broken';
/** 지금 진행을 맡은 탭 */
export const OWNER_KEY = 'isekai-vote:owner';

export interface Loaded { file: SaveFile | null; notice: 'none' | 'corrupt' | 'unavailable' }

export function loadGame(store: Store | null): Loaded {
  let text: string | null;
  try {
    if (!store) return { file: null, notice: 'unavailable' };
    text = store.getItem(SAVE_KEY);
  } catch {
    return { file: null, notice: 'unavailable' };
  }
  if (text === null) return { file: null, notice: 'none' };
  const file = decodeSave(text);
  if (file) return { file, notice: 'none' };
  write(store, BROKEN_KEY, text);
  return { file: null, notice: 'corrupt' };
}

export const saveGame = (store: Store | null, file: SaveFile): boolean => write(store, SAVE_KEY, encodeSave(file));

export function write(store: Store | null, key: string, value: string): boolean {
  try {
    if (!store) return false;
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** 접근만 해도 오류를 내는 브라우저가 있다 */
export function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
