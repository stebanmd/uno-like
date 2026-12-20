import { parseRules } from '@lastcard/shared';
import { isMove, parseCode, parseHello } from './validate';

it('rejects blank names and trims long ones to 20 characters', () => {
  expect(parseHello({ playerId: 'x', name: '   ' })).toBeNull();
  expect(parseHello({ playerId: 'x', name: 'a'.repeat(500) })!.name).toHaveLength(20);
  expect(parseHello({ playerId: 'x', name: '  Ana  ' })).toEqual({ playerId: 'x', name: 'Ana' });
});

it('rejects bad player ids', () => {
  expect(parseHello({ playerId: '', name: 'Ana' })).toBeNull();
  expect(parseHello({ playerId: 'x'.repeat(65), name: 'Ana' })).toBeNull();
  expect(parseHello(null)).toBeNull();
  expect(parseHello('Ana')).toBeNull();
});

it('normalises room codes typed on a phone', () => {
  expect(parseCode(' abcd ')).toBe('ABCD');
  expect(parseCode(1234)).toBeNull();
  expect(parseCode('ABCDE')).toBeNull();
});

it('accepts only well-formed moves', () => {
  expect(isMove({ type: 'play', cardId: 3 })).toBe(true);
  expect(isMove({ type: 'play', cardId: 3, chosenColor: 'red' })).toBe(true);
  expect(isMove({ type: 'play', cardId: 'x' })).toBe(false);
  expect(isMove({ type: 'play', cardId: 3, chosenColor: 'pink' })).toBe(false);
  expect(isMove({ type: 'play', cardId: 3, swapWith: 2 })).toBe(true);
  expect(isMove({ type: 'play', cardId: 3, swapWith: 'Ada' })).toBe(false);
  expect(isMove({ type: 'draw' })).toBe(true);
  expect(isMove({ type: 'shuffle' })).toBe(false);
  expect(isMove(null)).toBe(false);
});

it('strips control and text-direction characters from names', () => {
  expect(parseHello({ playerId: 'x', name: 'An\u0000a\u202E\u0007' })!.name).toBe('Ana');
});

it('never cuts a name in the middle of an emoji', () => {
  const name = parseHello({ playerId: 'x', name: `${'a'.repeat(19)}😀😀` })!.name;
  expect([...name]).toHaveLength(20);
  expect(name.endsWith('😀')).toBe(true);
});

it('reads house rules and falls back to the standard rules', () => {
  expect(
    parseRules({ stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false }),
  ).toEqual({
    stacking: true,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
  expect(
    parseRules({ stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false }),
  ).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
  expect(parseRules({ stacking: 'yes' })).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
  expect(parseRules(undefined)).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
});
