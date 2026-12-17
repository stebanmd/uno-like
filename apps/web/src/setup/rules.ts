import { DEFAULT_RULES, parseRules, type Rules } from '@lastcard/shared';

export interface HouseRule {
  key: keyof Rules;
  name: string;
  description: string;
}

export const HOUSE_RULES: HouseRule[] = [
  {
    key: 'stacking',
    name: 'Stack +2 and +4',
    description: "Answer a +2 with a +2, or a +4 with a +4. The sum keeps growing until someone can't, and they draw it all.",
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
