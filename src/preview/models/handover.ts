export interface ShiftItem {
  readonly id: string;
  readonly label: string;
  readonly type: 'Balance' | 'Cleaning';
  readonly before: string;
}
export interface ClosedShift {
  readonly number: number;
  readonly actor: string;
  readonly time: string;
  readonly expected: number;
  readonly counted: number;
  readonly items: readonly ShiftItem[];
}
export interface ShiftReview {
  seen: Map<string, string>;
  recount?: string;
}
export function review(): ShiftReview {
  return { seen: new Map() };
}
