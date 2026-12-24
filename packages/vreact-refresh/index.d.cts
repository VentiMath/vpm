declare function refresh(
  api: { types: object; env(): string },
  options?: refresh.Options,
): { name: string; visitor: object; pre: () => void };
declare namespace refresh {
  interface Options {
    skipEnvCheck?: boolean;
    emitFullSignatures?: boolean;
    refreshReg?: string;
    refreshSig?: string;
  }
}
export = refresh;
