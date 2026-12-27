export interface RequestController {
  readonly request: Request;
  respondWith(response: Response): void;
  errorWith(error: unknown): void;
}
export interface RequestEvent {
  request: Request;
  requestId: string;
  controller: RequestController;
}
export interface ResponseEvent {
  request: Request;
  requestId: string;
  response: Response;
  isMockedResponse: boolean;
}
interface Events {
  request: RequestEvent;
  response: ResponseEvent;
}
type Listener<T extends keyof Events> = (
  event: Events[T],
) => void | Promise<void>;
export declare class FetchInterceptor {
  readonly readyState: "INACTIVE" | "APPLIED" | "DISPOSED";
  apply(): void;
  dispose(): void;
  on<T extends keyof Events>(type: T, listener: Listener<T>): this;
  off<T extends keyof Events>(type: T, listener: Listener<T>): this;
  removeAllListeners(type?: keyof Events): this;
}
