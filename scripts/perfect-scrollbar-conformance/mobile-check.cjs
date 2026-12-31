'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {compileFunction} = require('node:vm');
const Detector = require('mobile-detect');
const {current, capabilityFirst} = require('./mobile-gate.cjs');
const [corpus, checkout, ref='origin/main'] = process.argv.slice(2);

// The optional private-checkout run evaluates the gate directly from the
// selected Git revision without importing the app or altering its settings.
let app;
const VpmDetector = require(process.env.VPM_MOBILE_ENTRY || "../../packages/vmobile-detect");
if (checkout) {
  const source = execFileSync('git',['show',ref+':src/@fuse/core/FuseScrollbars/FuseScrollbars.tsx'],{cwd:checkout,encoding:'utf8'});
  const gate = source.match(/^const hasWindow = [\s\S]*?^const isMobile = [^;]+;/m);
  assert.ok(gate, 'review FuseScrollbars after a change to the module-level decision');
  const evaluate = compileFunction(gate[0]+'\nreturn isMobile;', ['window','navigator','Capacitor','MobileDetect']);
  app = (browser,native,detector = Detector) => evaluate(browser,browser?.navigator,{isNativePlatform:native},detector);
}
const examples = [
  ['desktop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',false],
  ['desktop-style iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',false],
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1',true],
  ['Android tablet', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',true],
  ['Opera Mini', 'Opera Mini/7.5',true],
  ['feature phone', 'ALCATEL_3020D/1.0 ObigoInternetBrowser/Q03C',true],
  ['Chromebook', 'Mozilla/5.0 (X11; CrOS x86_64 14469.0.0) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36',false],
  ['Windows convertible', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Touch) AppleWebKit/537.36 Chrome/141.0.0.0 Safari/537.36',false],
  ['iPad in desktop mode', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',false],
  ['Android WebView', 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro Build/AP2A.240605.024; wv) AppleWebKit/537.36 Version/4.0 Chrome/129.0.6668.81 Mobile Safari/537.36',true],
  ['Chrome iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/140.0.0.0 Mobile/15E148 Safari/604.1',true],
  ['empty', '',false],
];
function check(ua, expectedMobile, mobile = expectedMobile) {
  assert.equal(Boolean(new VpmDetector(ua).mobile()), mobile, ua);
  for(const touchStart of [false,true]) for(const points of [0,2]) for(const native of [false,true]) {
    const browser={navigator:{userAgent:ua,maxTouchPoints:points}};
    if(touchStart) browser.ontouchstart=null;
    const expected=Boolean(touchStart || points || native || expectedMobile);
    let lookups=0;
    class Counted extends Detector {constructor(value){super(value);lookups++;}}
    assert.equal(current(browser,()=>native),expected);
    assert.equal(capabilityFirst(browser,()=>native,Counted),expected);
    assert.equal(lookups,touchStart || points || native ? 0 : 1);
    if(app) assert.equal(app(browser,()=>native),expected);
    const actual = (app || current)(browser, () => native, VpmDetector);
    assert.equal(actual, Boolean(touchStart || points || native || mobile), ua);
    assert.equal(capabilityFirst(browser,()=>native,VpmDetector),actual,ua);
  }
}
for(const [,ua,mobile] of examples) check(ua,mobile);
const unexpected = ()=>{ throw Error('Server consulted a browser signal'); };
for(const gate of [current,capabilityFirst,app].filter(Boolean)) assert.equal(gate(undefined,unexpected),false);
if (corpus!=='-') {
  const file=corpus && corpus!=='bundled' ? fs.readFileSync(corpus) : require('node:zlib').gunzipSync(
    fs.readFileSync(require('node:path').join(__dirname, '../../packages/vmobile-detect/test/user-agents.js.gz')));
  assert.equal(createHash('sha256').update(file).digest('hex'),'5d2a75e99f86bdf7d2484fb42965edf58db82ead713e6ceaacf27abe1b2101b6');
  const text=file.toString('utf8');
  const rows=Object.values(JSON.parse(text.slice(text.indexOf('{'),text.indexOf('};')+1))).flat();
  const uas=new Set(rows.map(row=>row.user_agent));
  const shortPattern=/android|iphone|ipad|ipod|mobile|silk\/|kindle|blackberry|opera mini/i;
  let mobile=0, missed=0, extra=0;
  let exceptions = 0;
  for(const ua of uas) {
    const result=Boolean(new Detector(ua).mobile());
    // The old detector classifies a Java client, a TV and a Windows toolbar as mobile.
    const exception = /^Java\/|HbbTV\/.*NetCast|Windows NT.*AlexaToolbar\//.test(ua);
    if (exception) { assert.equal(result,true); exceptions++; }
    check(ua,result,exception ? false : result);
    mobile+=Number(result);
    missed+=Number(result&&!shortPattern.test(ua));
    extra+=Number(!result&&shortPattern.test(ua));
  }
  assert.deepEqual([uas.size,mobile,missed,extra],[1590,1523,72,0]);
  assert.equal(exceptions, 3);
  console.log('12,720 simulated decisions, three intentional VPM differences without touch or native capability.');
}
console.log('Scrollbar decision, SSR and fallback call counts passed'+(app?' against the actual app gate.':'.'));
