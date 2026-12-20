export interface Room {
  number: number;
  cycle?: number;
  type: string;
  capacity: number;
  rate: number;
  dirty: boolean;
  maintenance: boolean;
}
export type Stay = {
  id: string;
  room: Room;
  name: string;
  from: string;
  to: string;
  time: string;
  guests: number;
  status: 'Confirmed' | 'In house' | 'Checked out' | 'Cancelled';
  due: number;
  total: number;
};

export type Action =
  | 'Reset preview'
  | 'Cancel reservation'
  | 'New reservation'
  | 'Owner recount'
  | 'Check in'
  | 'Check out'
  | 'Record payment'
  | 'Close shift';
