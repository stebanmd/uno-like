import { DEFAULT_RULES, parseRules, type Rules } from '@lastcard/shared';

export interface HouseRule {
  key: keyof Rules;
  name: string;
  label: string;
  description: string;
}

export const HOUSE_RULES: HouseRule[] = [
  {
    key: 'stacking',
    name: 'Stack +2 and +4',
    label: 'Stack',
    description: "Answer a +2 with a +2, or a +4 with a +4. The sum keeps growing until someone can't, and they draw it all.",
  },
  {
    key: 'drawUntilMatch',
    name: 'Draw until you match',
    label: "Draw 'til match",
    description: 'With no playable card, keep drawing until one fits. Then play it, or keep it and draw again.',
  },
  {
    key: 'jumpIn',
    name: 'Jump in',
    label: 'Jump in',
    description: 'Hold the exact card just played? Jump in out of turn before the timer runs out. Play carries on from you.',
  },
  {
    key: 'challenge',
    name: 'Challenge',
    label: 'Challenge',
    description:
      'Hit by a +4? Challenge it. If they held a card they could have played instead (wilds aside), they draw the cards. If not, you draw them plus 2.',
  },
  {
    key: 'swapTwist',
    name: "Swap 'n Twist",
    label: "Swap 'n Twist",
    description:
      'Adds two new cards to every colour. Swap: trade hands with the player you pick. Twist: every hand moves one seat along the direction of play.',
  },
  {
    key: 'chaoticCards',
    name: 'Chaotic Cards',
    label: 'Chaotic Cards',
    description:
      'Adds black cards that play on anything and leave the colour as it was. TNT: an explosion of carts for everyone. Trap: be carefull when drawing your next card.',
  },
];

const RULES = 'lc.rules';

export function loadRules(): Rules {
  try {
    return parseRules(JSON.parse(localStorage.getItem(RULES) ?? 'null'));
  } catch {
    return DEFAULT_RULES;
  }
}

export const saveRules = (rules: Rules): void => localStorage.setItem(RULES, JSON.stringify(rules));
