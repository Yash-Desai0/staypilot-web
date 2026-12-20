import { ActivityEntry } from '../models/activity';
export function visibleEvents(events: ActivityEntry[], role: string, filter: Record<string, string>) {
  const query = filter.search?.trim().toLowerCase();
  return events.filter((e) => {
    if (
      role !== 'Owner' &&
      (role !== 'Receptionist' || e.category === 'Rooms' || e.category === 'Housekeeping')
    )
      return false;
    return (
      (!filter.role || filter.role === e.actor) &&
      (!filter.category || filter.category === e.category) &&
      (!query ||
        [e.actor, e.category, e.message, e.time, 'Shift ' + e.shift]
          .join(' ')
          .toLowerCase()
          .includes(query))
    );
  });
}
export function priority(arrival: string | undefined, now: string) {
  if (!arrival) return 'Routine';
  const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const gap = minutes(arrival) - minutes(now);
  return gap <= 0 ? 'Arrival due' : gap <= 60 ? 'Due within 1h' : 'Later today';
}
