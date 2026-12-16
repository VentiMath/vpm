'use strict';

// Classify the browser once. Do not infer touch or shell capabilities here:
// FuseScrollbars supplies those signals separately, even on desktop-style iPads.
function classify(ua) {
  if (!ua) return null;
  if (/iPad/i.test(ua)) return 'iPad';
  if (/iPhone|iPod/i.test(ua)) return 'iPhone';
  if (/Lumia\b/i.test(ua)) return 'NokiaLumia';
  if (/WPDesktop|Windows Phone|IEMobile|Windows CE/i.test(ua)) return 'UnknownMobile';
  if (/Kindle/i.test(ua)) return 'Kindle';
  if (/PlayBook/i.test(ua)) return 'BlackBerryTablet';
  if (/BlackBerry|BB10/i.test(ua)) return 'BlackBerry';
  if (/Android|Silk\b/i.test(ua)) {
    if (/Pixel\b/i.test(ua)) return 'Pixel';
    if (/Tablet/i.test(ua)) return 'GenericTablet';
    return /Mobile/i.test(ua) ? 'UnknownMobile' : 'UnknownTablet';
  }
  if (/\bARMBJS\b|Windows NT[^)]*;\s*ARM;[^)]*Tablet PC/i.test(ua)) return 'SurfaceTablet';
  if (/Nintendo (?:3DS|DSi)/i.test(ua)) return 'Nintendo';
  if (/\bZ[0-9]{3}m\b/i.test(ua)) return 'HTC';
  if (/Windows NT|Macintosh|X11/i.test(ua)) return null;
  if (/Tablet/i.test(ua)) return 'GenericTablet';
  if (/bot\b|crawler|spider/i.test(ua)) return null;
  if (/Opera Mini|Opera Mobi|Mobile/i.test(ua)) return 'UnknownMobile';
  if (/NF-Browser|UCWEB|PalmSource|Nokia|Symbian|ALCATEL|MIDP|CLDC|PalmOS|NetFront|UP\.Browser|WAP/i.test(ua)) return 'GenericPhone';
  return null;
}

module.exports = class MobileDetect {
  #result;
  constructor(userAgent) {
    if (typeof userAgent !== 'string') throw new TypeError('Expected a user agent string');
    this.#result = classify(userAgent);
  }
  mobile() { return this.#result; }
};
