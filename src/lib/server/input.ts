import type { SquareType } from '../domain/types.ts';
import { GameError } from './errors.ts';

export function text(value: unknown, label: string, max = 60): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) throw new GameError(400, `${label} is required.`);
  if (trimmed.length > max) {
    throw new GameError(400, `${label} can be at most ${max} characters.`);
  }
  return trimmed;
}

export function bool(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new GameError(400, 'Expected true or false.');
  return value;
}

export interface Goal {
  title: string;
  type: SquareType;
  weeklyTarget: number;
}

export function goal(body: Record<string, unknown>): Goal {
  const type = body.type;
  if (type !== 'habit' && type !== 'one_off') throw new GameError(400, 'Pick a square type.');
  const weeklyTarget = type === 'habit' ? Number(body.weeklyTarget) : 1;
  if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 14) {
    throw new GameError(400, 'Weekly target must be between 1 and 14.');
  }
  return { title: text(body.title, 'Title'), type, weeklyTarget };
}
