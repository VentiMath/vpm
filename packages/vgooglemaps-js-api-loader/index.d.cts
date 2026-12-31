export interface APIOptions {
  key?: string;
  v?: string;
  language?: string;
  region?: string;
  libraries?: readonly string[];
  authReferrerPolicy?: "origin";
  mapIds?: readonly string[];
  channel?: string;
  solutionChannel?: string;
  id?: string;
  nonce?: string;
}
export interface Point {
  lat: number;
  lng: number;
}
export interface MapInstance {
  setCenter(center: Point): void;
  setZoom(zoom: number): void;
  getZoom(): number | undefined;
}
export interface MarkerInstance {
  setMap(map: MapInstance | null): void;
  setPosition(position: Point): void;
}
export interface LibraryMap {
  maps: {
    Map: new (
      element: HTMLElement,
      options?: { center?: Point; zoom?: number },
    ) => MapInstance;
  };
  marker: {
    Marker: new (options?: {
      position?: Point;
      map?: MapInstance;
    }) => MarkerInstance;
  };
}
export type MapsWindow = {
  maps: LibraryMap["maps"] &
    Partial<LibraryMap["marker"]> & { importLibrary?: typeof importLibrary };
};
export declare function setOptions(options: APIOptions): void;
export declare function importLibrary<K extends string>(
  name: K,
): Promise<K extends keyof LibraryMap ? LibraryMap[K] : unknown>;
export interface LoaderOptions extends APIOptions {
  apiKey?: string;
  version?: string;
}
export declare class Loader {
  constructor(options: LoaderOptions);
  load(): Promise<MapsWindow>;
  importLibrary: typeof importLibrary;
}
