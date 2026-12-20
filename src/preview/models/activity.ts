export const categories = ['Front desk', 'Payments', 'Rooms', 'Housekeeping', 'Handover'] as const;
export type Category = (typeof categories)[number];
export interface ActivityEntry {
  readonly id: number;
  readonly actor: string;
  readonly time: string;
  readonly category: Category;
  readonly shift: number;
  readonly message: string;
  readonly room?: number;
}
export function entry(
  id: number,
  actor: string,
  time: string,
  category: Category,
  shift: number,
  message: string,
  room?: number,
): ActivityEntry {
  return Object.freeze({ id, actor, time, category, shift, message, room });
}
