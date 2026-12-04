declare function onExit(callback: onExit.Handler, options?: {alwaysLast?: boolean}): () => void;
declare namespace onExit {
  type Signal = 'SIGABRT' | 'SIGALRM' | 'SIGBREAK' | 'SIGBUS' | 'SIGCHLD' | 'SIGCONT' | 'SIGFPE' | 'SIGHUP' | 'SIGILL' | 'SIGINT' | 'SIGIO' | 'SIGIOT' | 'SIGKILL' | 'SIGPIPE' | 'SIGPOLL' | 'SIGPROF' | 'SIGPWR' | 'SIGQUIT' | 'SIGSEGV' | 'SIGSTKFLT' | 'SIGSTOP' | 'SIGSYS' | 'SIGTERM' | 'SIGTRAP' | 'SIGTSTP' | 'SIGTTIN' | 'SIGTTOU' | 'SIGUNUSED' | 'SIGURG' | 'SIGUSR1' | 'SIGUSR2' | 'SIGVTALRM' | 'SIGWINCH' | 'SIGXCPU' | 'SIGXFSZ';
  type Handler = (code: number | null | undefined, signal: Signal | null) => true | void;
  function onExit(callback: Handler, options?: {alwaysLast?: boolean}): () => void;
  function load(): void;
  function unload(): void;
  const signals: Signal[];
}
export = onExit;
