#!/usr/bin/env node
'use strict';

async function main() {
  const { parseOptions, helpText } = require('./options');
  const options = parseOptions();
  if (options.printHelp) return console.error(helpText);
  const entry = await require('./loader').getUserFunction(options.sourceLocation, options.target, options.signatureType);
  if (!entry) throw new Error('Function startup failed');
  if (options.enableExecutionId) require('./logger').loggingHandlerAddExecutionContext();
  const server = require('./server').getServer(entry.userFunction, { ...options, signatureType: entry.signatureType });
  server.setTimeout(0);
  server.listen(options.port, () => {
    require('./invoker').installShutdown(server);
    if (process.env.NODE_ENV !== 'production') console.log('Serving ' + options.target + ' at http://localhost:' + server.address().port + '/');
  });
}

exports.main = main;
if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
