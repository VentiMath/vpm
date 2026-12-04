export interface SignalChild {
  kill(signal?:string | number): boolean;
  once(event:string, listener:(...args:any[])=>void): unknown;
  removeListener(event:string, listener:(...args:any[])=>void): unknown;
}
export function proxySignals(child:SignalChild): () => void;
