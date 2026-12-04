import command = require('../index.cjs');
const parsed: string | null | undefined = command('#!/usr/bin/env node');
// @ts-expect-error only string input is supported
command(12);
void parsed;
