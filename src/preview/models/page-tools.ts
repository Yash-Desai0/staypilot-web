import { categories } from './activity';
export interface FilterField {
  key: string;
  label: string;
  options?: string[];
  kind?: 'date' | 'text';
}
export interface PageTools {
  icon: string;
  help: string;
  fields: FilterField[];
}
const room = { key: 'room', label: 'Room number' };
const type = { key: 'type', label: 'Room type' };
const search = { key: 'search', label: 'Guest or room' };
const arrival = { key: 'arrival', label: 'Arrival date', kind: 'date' } as const;
export const pages: Record<string, PageTools> = {
  Overview: {
    icon: 'th-large',
    help: 'Filter today’s stays by guest or room. Totals and alerts always cover the whole hotel.',
    fields: [search, type],
  },
  Reservations: {
    icon: 'calendar',
    help: 'Search guest names or exact room prefixes. Combine status, type and arrival date to narrow the list.',
    fields: [
      search,
      { key: 'status', label: 'Status', options: ['Confirmed', 'In house', 'Checked out', 'Cancelled'] },
      type,
      arrival,
    ],
  },
  Calendar: {
    icon: 'calendar',
    help: 'Choose a date range with the calendar controls. Select + to reserve a night or a guest to review a stay.',
    fields: [room, type],
  },
  Rooms: {
    icon: 'building',
    help: 'Find rooms by number, type or current status. Owners can edit nightly rates and readiness with a reason.',
    fields: [
      room,
      type,
      {
        key: 'status',
        label: 'Room status',
        options: ['Occupied', 'Available', 'Reserved', 'Needs cleaning', 'Maintenance'],
      },
    ],
  },
  Housekeeping: {
    icon: 'sparkles',
    help: 'Arrival alerts start 60 minutes before check-in. Mark ready after inspection. Filters apply to open tasks.',
    fields: [room, type, { key: 'arrival', label: 'Arrival today', options: ['Yes', 'No'] }],
  },
  Payments: {
    icon: 'wallet',
    help: 'Filter bills and receipts by guest, room or type. Method filters match stays with a payment by that method. Totals always cover the hotel.',
    fields: [search, type, { key: 'method', label: 'Payment method', options: ['Cash', 'UPI'] }],
  },
  'Shift handover': {
    icon: 'arrow-right-arrow-left',
    help: 'Filter the handover comparison. Acknowledging an item does not resolve it or change the original count.',
    fields: [
      { key: 'item', label: 'Item type', options: ['Balance', 'Cleaning'] },
      { key: 'seen', label: 'Acknowledgement', options: ['Seen', 'Unseen'] },
    ],
  },
  Activity: {
    icon: 'history',
    help: 'Search the current hotel’s activity history, newest first. Combine filters to narrow the timeline.',
    fields: [
      { key: 'search', label: 'Search events' },
      { key: 'category', label: 'Event type', options: [...categories] },
      { key: 'role', label: 'Recorded by', options: ['Owner', 'Receptionist', 'Housekeeping'] },
    ],
  },
};
