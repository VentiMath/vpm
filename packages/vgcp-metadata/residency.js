'use strict';

// Compatibility surface for Google Cloud metadata clients, Apache-2.0.
// Google LLC 2022. VPM uses local hints only, with no network discovery here.
const fs = require('node:fs');
const os = require('node:os');
const bios = '/sys/class/dmi/id/';
const paths = Object.freeze({BIOS_DATE:bios + 'bios_date', BIOS_VENDOR:bios + 'bios_vendor'});
const variables = ['K_SERVICE','CLOUD_RUN_WORKER_POOL','FUNCTION_NAME','CLOUD_RUN_JOB'];

function isGoogleCloudServerless() {
  return variables.some(name => Boolean(process.env[name]));
}

function isGoogleComputeEngineLinux() {
  if (os.platform() !== 'linux') return false;
  try {
    fs.statSync(paths.BIOS_DATE);
    return String(fs.readFileSync(paths.BIOS_VENDOR, 'utf8')).includes('Google');
  } catch { return false; }
}

function isGoogleComputeEngineMACAddress() {
  try {
    return Object.values(os.networkInterfaces()).some(entries =>
      entries?.some(({mac}) => /^42:01(:[\da-f]{2}){4}$/i.test(mac)));
  } catch { return false; }
}

const isGoogleComputeEngine = () => isGoogleComputeEngineLinux() || isGoogleComputeEngineMACAddress();
const detectGCPResidency = () => isGoogleCloudServerless() || isGoogleComputeEngine();
module.exports = {GCE_LINUX_BIOS_PATHS:paths, isGoogleCloudServerless, isGoogleComputeEngineLinux,
  isGoogleComputeEngineMACAddress, isGoogleComputeEngine, detectGCPResidency};
