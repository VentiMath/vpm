export * from "./application";
import type { Descriptors as ClientDescriptors } from "./application";
export interface Descriptors extends ClientDescriptors {
  longrunning?: Record<string, import("../build/src/longRunningCalls/longRunningDescriptor").LongRunningDescriptor>;
}
// The unused admin/LRO compatibility surface remains explicitly upstream-derived.
export { OperationsClient } from "../build/src/operationsClient";
export { IamClient } from "../build/src/iamService";
export { LongRunningDescriptor as LongrunningDescriptor } from "../build/src/longRunningCalls/longRunningDescriptor";
export {
  Operation,
  operation,
} from "../build/src/longRunningCalls/longrunning";
export type { LROperation } from "../build/src/clientInterface";
export * as LocationProtos from "../build/protos/locations";
export * as IamProtos from "../build/protos/iam_service";
export * as operationsProtos from "../build/protos/operations";
export declare const lro: typeof import("../build/src/index").lro;
