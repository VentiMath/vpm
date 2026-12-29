export interface Agent {
  browser: string;
  versions: (string | null)[];
  prefix: string;
  prefix_exceptions?: Record<string, string>;
  usage_global: Record<string, number>;
  release_date: Record<string, number | null>;
}
export interface PackedFeature {
  A: string | Record<string, string>;
  B: number;
  C: string;
  D?: boolean;
}
export interface Feature {
  status: string;
  title: string;
  shown: boolean | undefined;
  stats: Record<string, Record<string, string>>;
}
export type RegionalUsage = Record<string, Record<string, number | null>>;
export declare const agents: Record<string, Agent>;
export declare function feature(input: PackedFeature): Feature;
export declare function region(input: string): RegionalUsage;
