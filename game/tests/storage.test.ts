import { expect, test } from 'vitest';
import { newGame } from '../src/core/engine.ts';
import { encodeSave, type SaveFile } from '../src/core/save.ts';
import { BROKEN_KEY, loadGame, SAVE_KEY, saveGame, type Store } from '../src/storage.ts';
import { seeded } from './helpers.ts';

const file = (): SaveFile => ({ state: newGame(seeded(1)), savedAt: 5, settings: { sound: false, reduceMotion: true } });
const memory = (init: Record<string, string> = {}) => {
  const data = new Map(Object.entries(init));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
};
const throwing: Store = { getItem() { throw new Error('막힘'); }, setItem() { throw new Error('막힘'); } };

test('저장하고 읽는다', () => {
  const store = memory();
  expect(saveGame(store, file())).toBe(true);
  expect(loadGame(store)).toEqual({ file: file(), notice: 'none' });
});

test('저장이 없으면 새 게임', () => {
  expect(loadGame(memory())).toEqual({ file: null, notice: 'none' });
});

test('망가진 저장은 따로 보관한다', () => {
  const store = memory({ [SAVE_KEY]: '{망가짐' });
  expect(loadGame(store)).toEqual({ file: null, notice: 'corrupt' });
  expect(store.data.get(BROKEN_KEY)).toBe('{망가짐');
});

test('저장이 막혀도 게임은 된다', () => {
  for (const store of [throwing, null]) {
    expect(loadGame(store)).toEqual({ file: null, notice: 'unavailable' });
    expect(saveGame(store, file())).toBe(false);
  }
});

test('보관할 자리가 없어도 망가진 저장을 알린다', () => {
  const full: Store = { getItem: () => '{', setItem() { throw new Error('가득 참'); } };
  expect(loadGame(full).notice).toBe('corrupt');
});

test('저장 문자열은 가져오기와 같은 형식이다', () => {
  const store = memory();
  saveGame(store, file());
  expect(store.data.get(SAVE_KEY)).toBe(encodeSave(file()));
});
