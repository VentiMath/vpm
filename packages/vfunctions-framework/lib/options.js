'use strict';

const args = require('vminimist');
const { resolve } = require('node:path');
const { isValidSignatureType } = require('./types');

class OptionsError extends Error {}

function milliseconds(value) {
  const seconds = typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : value;
  if (Number.isSafeInteger(seconds) && seconds >= 0 && seconds <= 2147483) return seconds * 1000;
  throw new OptionsError('Timeout must be an integer from 0 through 2147483 seconds');
}

function parseOptions(argv = process.argv, env = process.env) {
  const input = args(argv, { string: ['source', 'target', 'port', 'timeout', 'signature-type', 'ignored-routes'] });
  const signatureType = input['signature-type'] ?? env.FUNCTION_SIGNATURE_TYPE ?? 'http';
  if (!isValidSignatureType(signatureType)) {
    throw new OptionsError('Function signature type must be one of: http, event, cloudevent.');
  }
  const log = input['log-execution-id'] ?? env.LOG_EXECUTION_ID;
  return {
    signatureType,
    target: input.target ?? env.FUNCTION_TARGET ?? 'function',
    port: input.port ?? env.PORT ?? '8080',
    sourceLocation: resolve(input.source ?? env.FUNCTION_SOURCE ?? ''),
    ignoredRoutes: input['ignored-routes'] ?? env.IGNORED_ROUTES ?? null,
    timeoutMilliseconds: milliseconds(input.timeout ?? env.CLOUD_RUN_TIMEOUT_SECONDS ?? 0),
    printHelp: argv[2] === '--help' || argv[2] === '-h',
    enableExecutionId: log === true || (typeof log === 'string' && log.toLowerCase() === 'true'),
  };
}

module.exports = {
  parseOptions, OptionsError, logExecutionIdSupported: true,
  helpText: 'vfunctions-framework --target=hello --source=. --port=8080 [--signature-type=http|event|cloudevent] [--timeout=seconds] [--log-execution-id] [--ignored-routes=path]',
};
