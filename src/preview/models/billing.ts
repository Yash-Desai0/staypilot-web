import { Stay } from './hotel';

export type Method = 'Cash' | 'UPI';
export interface Payment {
  readonly stay: Stay;
  readonly key: string;
  readonly amount: number;
  readonly method: Method;
  readonly reference: string;
}
export interface Receipt extends Payment {
  readonly id: string;
  readonly shift: number;
  readonly date: string;
  readonly balance: number;
  readonly actor: string;
}
export type PaymentResult = { error: string } | { receipt: Receipt; replay: boolean };
