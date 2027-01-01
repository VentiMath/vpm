'use strict';

const {Gaxios} = require('./lib/gaxios');
const errors = require('./lib/common');
const client = new Gaxios();

exports.Gaxios = Gaxios;
exports.GaxiosError = errors.GaxiosError;
exports.GAXIOS_ERROR_SYMBOL = errors.GAXIOS_ERROR_SYMBOL;
exports.defaultErrorRedactor = errors.defaultErrorRedactor;
exports.GaxiosInterceptorManager = require('./lib/interceptor').GaxiosInterceptorManager;
exports.instance = client;
exports.request = options => client.request(options);
