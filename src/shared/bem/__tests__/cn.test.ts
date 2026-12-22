import { expect, it } from 'vitest';
import { modsClassName } from '../index.js';

it('returns a string even when a block has no modifiers', () => {
  expect(modsClassName('rg-chat')).toBe('');
  expect(modsClassName('rg-chat rg-chat_active host')).toBe(
    'rg-chat_active host',
  );
});
