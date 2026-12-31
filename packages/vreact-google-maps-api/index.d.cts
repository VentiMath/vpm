import type { CSSProperties, ReactElement, ReactNode } from "react";
import type { Point } from "vgooglemaps-js-api-loader";
export interface UseJsApiLoaderOptions {
  googleMapsApiKey: string;
  id?: string;
  version?: string;
  language?: string;
  region?: string;
  nonce?: string;
}
export declare function useJsApiLoader(options: UseJsApiLoaderOptions): {
  isLoaded: boolean;
  loadError: Error | undefined;
};
export interface GoogleMapProps {
  id?: string;
  mapContainerStyle?: CSSProperties;
  mapContainerClassName?: string;
  center: Point;
  zoom: number;
  children?: ReactNode;
}
export declare function GoogleMap(props: GoogleMapProps): ReactElement;
export interface MarkerProps {
  position: Point;
}
export declare function Marker(props: MarkerProps): null;
