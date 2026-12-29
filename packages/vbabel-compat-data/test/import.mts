import { plugins, nativeModules } from "vbabel-compat-data";
import all from "vbabel-compat-data/plugins";
import modules from "vbabel-compat-data/native-modules";
const versions: string[] = [
  all["transform-classes"].chrome,
  plugins["transform-classes"].chrome,
  nativeModules["es6.module"].node,
  modules["es6.module"].node,
];
