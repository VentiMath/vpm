import type {SignalChild} from './proxy-signals.cjs';
export interface WatchdogProcess extends SignalChild {
  pid?: number;
  connected: boolean;
  on(event:string, listener:(...args:any[])=>void): this;
  send(message:any, ...args:any[]): boolean;
  disconnect(): void;
}
export function watchdog(child:SignalChild & {pid?:number}): WatchdogProcess;
