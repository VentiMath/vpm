'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const entry = process.env.VPM_FRESH_ENTRY || require('node:path').resolve(__dirname,'..');
const fresh = require(entry + '/legacy.js');
const current = require(entry);
const latest = require('./fixtures/fresh-3.0.0.mjs');
const response = headers => ({getHeader(name) { return headers[name]; }});
const upstream = require('./fixtures/fresh-2.0.0.cjs');
const early = 'Wed, 21 Oct 2015 07:28:00 GMT';
const late = 'Thu, 22 Oct 2015 07:28:00 GMT';

test('matches upstream ordinary ETag, date, and cache-control combinations', () => {
  for (const noneMatch of [undefined, '', '*', '"a"', 'W/"a"', '"b", "a"', '"b"']) {
    for (const etag of [undefined, '"a"', 'W/"a"', '"c"']) {
      for (const modified of [undefined, early, late, 'bad date']) {
        for (const cache of [undefined, 'no-cache', 'max-age=0', 'public, no-cache']) {
          const req = { 'if-none-match': noneMatch, 'if-modified-since': modified, 'cache-control': cache };
          const res = { etag, 'last-modified': late };
          assert.equal(fresh(req, res), upstream(req, res));
        }
      }
    }
  }
});

test('If-None-Match takes precedence over dates, including a nonmatch', () => {
  assert.equal(fresh({ 'if-none-match': '"a"', 'if-modified-since': early }, { etag: '"a"', 'last-modified': late }), true);
  assert.equal(fresh({ 'if-none-match': '"b"', 'if-modified-since': late }, { etag: '"a"', 'last-modified': early }), false);
});

test('parses quoted commas, backslashes, tabs, empty tags, and weak validators', () => {
  for (const tag of ['"a,b"', '"a\\b"', '""', '"\u00ff"']) {
    assert.equal(fresh({ 'if-none-match': '\t "other",\tW/' + tag + '\t' }, { etag: tag }), true);
    assert.equal(fresh({ 'if-none-match': tag }, { etag: 'W/' + tag }), true);
  }
  assert.equal(fresh({ 'if-none-match': ' , , "a",, ' }, { etag: '"a"' }), true);
  assert.equal(fresh({ 'if-none-match': '\t* ' }, {}), true);
});

test('does not accept malformed entity tags or ignore a malformed trailing member', () => {
  for (const value of ['a', 'w/"a"', '"a', '"a"junk', '"a" "b"', '"a",bad', '*,"a"', '"a b"', '"a\nb"', '"\u0100"', '*\n']) {
    assert.equal(fresh({ 'if-none-match': value }, { etag: '"a"' }), false, value);
    assert.equal(fresh({ 'if-none-match': value }, { etag: value }), false, value);
  }
});

test('honors case-insensitive no-cache directives outside quoted extension values', () => {
  for (const cache of ['NO-CACHE', 'public, No-Cache', 'no-cache="ETag"', 'private="a,b",\tNO-CACHE', 'NO-CACHE = "x"']) {
    assert.equal(fresh({ 'if-none-match': '*', 'cache-control': cache }, {}), false, cache);
  }
  for (const cache of ['x="a,no-cache"', 'x="a,\\\"no-cache,b"', 'x-no-cache', 'no-cachex', 'max-age=0']) {
    assert.equal(fresh({ 'if-none-match': '*', 'cache-control': cache }, {}), true, cache);
  }
});

test('accepts repeated tag/cache-control fields supplied as string arrays', () => {
  assert.equal(fresh({ 'if-none-match': ['"a"', 'W/"b,c"'] }, { etag: '"b,c"' }), true);
  assert.equal(fresh({ 'if-none-match': ['"a"'], 'cache-control': ['max-age=0', 'NO-CACHE'] }, { etag: '"a"' }), false);
});

test('invalid types and dates are stale and do not override tag precedence', () => {
  for (const value of [0, 123, null, {}, ['"a"', 1]]) {
    assert.equal(fresh({ 'if-none-match': value, 'if-modified-since': late }, { etag: '"a"', 'last-modified': early }), false);
  }
  for (const date of ['invalid', '', undefined, 1, [early]]) {
    assert.equal(fresh({ 'if-modified-since': date }, { 'last-modified': early }), false);
    assert.equal(fresh({ 'if-modified-since': late }, { 'last-modified': date }), false);
  }
  assert.equal(fresh({}, {}), false);
});

test('matches an independent model for 2000 generated valid tag lists', () => {
  let seed = 123456;
  function next(n) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; }
  const chars = ['a', 'b', ',', '\\', '!', '\u00ff'];
  for (let round = 0; round < 2000; round++) {
    const tokens = [];
    for (let count = next(5) + 1; count > 0; count--) {
      let text = ''; for (let i = next(8); i > 0; i--) text += chars[next(chars.length)];
      tokens.push((next(2) ? 'W/' : '') + '"' + text + '"');
    }
    const target = next(2) ? tokens[next(tokens.length)] : '"absent"';
    const opaque = value => value.startsWith('W/') ? value.slice(2) : value;
    assert.equal(fresh({ 'if-none-match': tokens.join(',\t') }, { etag: target }), tokens.some(tag => opaque(tag) === opaque(target)));
  }
});

test('wildcard and tag-list scans stay linear on long space runs', () => {
  for (const value of ['*', ' *', '*\t', ' \t* \t']) assert.equal(fresh({ 'if-none-match': value }, {}), true, JSON.stringify(value));
  for (const value of ['**', '* *', '"*"', '*,', '*x']) assert.equal(fresh({ 'if-none-match': value }, { etag: '"a"' }), false, JSON.stringify(value));
  const spaces = ' '.repeat(65536);
  const started = process.hrtime.bigint();
  assert.equal(fresh({ 'if-none-match': '*' + spaces + 'x' }, { etag: '"a"' }), false);
  assert.equal(fresh({ 'if-none-match': spaces + '*' + spaces }, { etag: '"a"' }), true);
  assert.equal(fresh({ 'if-none-match': '"a"' + spaces + 'x' }, { etag: '"a"' }), false);
  assert.ok(Number(process.hrtime.bigint() - started) / 1e6 < 100, 'long space runs must not backtrack');
});

test('current API keeps response receivers, precedence, and strong range semantics', () => {
  const res={etag:'"a"',getHeader(name){return this[name];}};
  assert.equal(current.fresh({'if-none-match':'W/"a"'},res),true);
  assert.equal(current.preconditionFailed({'if-match':'W/"a"'},res),true);
  assert.equal(current.allowsRange({'if-range':'"a"'},res),true);
  assert.equal(current.allowsRange({'if-range':'W/"a"'},res),false);
  const date=response({'last-modified':early});
  assert.equal(current.allowsRange({'if-range':early},date),false);
  assert.equal(current.allowsRange({'if-range':early},date,{lastModifiedIsStrong:true}),true);
  assert.equal(current.fresh({'if-none-match':'','if-modified-since':late},date),false);
  assert.equal(fresh({'if-none-match':'','if-modified-since':late},{'last-modified':early}),true);
});
test('current comparisons retain strict ETag characters throughout the whole list', () => {
  for(const tag of ['"a b"','"a\nb"','"\u007f"','"\u0100"','"a"\n']) {
    assert.equal(current.fresh({'if-none-match':tag},response({etag:tag})),false);
    assert.equal(current.preconditionFailed({'if-match':tag},response({etag:tag})),true);
    assert.equal(current.allowsRange({'if-range':tag},response({etag:tag})),false);
    assert.equal(current.fresh({'if-none-match':'"a",'+tag},response({etag:'"a"'})),false);
  }
});
test('current date checks use HTTP syntax and keep leap-second ordering', () => {
  for(const date of ['2015-10-21T07:28:00Z',early+'\n','Wed, 21 Oct 2015 24:00:00 GMT']) {
    assert.equal(current.fresh({'if-modified-since':date},response({'last-modified':early})),false);
  }
  const leap='Sat, 31 Dec 2016 23:59:60 GMT';
  assert.equal(current.fresh({'if-modified-since':leap},response({'last-modified':leap})),true);
  assert.equal(current.fresh({'if-modified-since':'Sun, 01 Jan 2017 00:00:00 GMT'},response({'last-modified':leap})),true);
  assert.equal(current.fresh({'if-modified-since':'Sat, 31 Dec 2016 23:59:59 GMT'},response({'last-modified':leap})),false);
});
test('current and legacy cache policy are explicit; wildcard avoids response reads', () => {
  const headers={'if-none-match':'*','cache-control':'no-cache'};
  assert.equal(current.fresh(headers,{getHeader(){throw Error('unneeded read');}}),true);
  assert.equal(fresh(headers,{}),false);
  assert.equal(current.fresh({'if-none-match':' * '},response({})),false);
  assert.equal(fresh({'if-none-match':' * '},{}),true);
});
test('current API matches generated valid tag and date conditions against fresh 3', () => {
  const fields=[undefined,'','*','"a"','W/"a"','"a,b"','"b", W/"a"',['"b"','"a"']];
  for(const condition of fields) for(const tag of [undefined,'"a"','W/"a"','"b"','"a,b"']) {
    const res=response({etag:tag,'last-modified':early});
    for(const date of [undefined,early,late]) {
      const headers={'if-none-match':condition,'if-modified-since':date,'if-match':condition,'if-unmodified-since':date,'if-range':condition};
      for(const name of ['fresh','preconditionFailed','allowsRange']) assert.equal(current[name](headers,res),latest[name](headers,res),name+JSON.stringify(headers));
    }
  }
});

test('four-digit date cache stays bounded and does not cache the moving RFC850 cutoff', () => {
  const date=require(entry+'/dates.cjs');
  for(let i=0;i<1000;i++) {
    const value=new Date(Date.UTC(2000,0,1,0,0,i)).toUTCString();
    assert.equal(current.fresh({'if-modified-since':value},response({'last-modified':value})),true);
  }
  assert.equal(date('Sat, 01 Jan 2000 00:00:00 GMT'),20000101000000);
  assert.ok(Number.isNaN(date(undefined)));
  const NativeDate=global.Date;
  try {
    global.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[Date.UTC(2026,0,1)]));}};
    assert.equal(date('Friday, 01-Jan-77 00:00:00 GMT'),19770101000000);
    global.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[Date.UTC(2027,0,1)]));}};
    assert.equal(date('Friday, 01-Jan-77 00:00:00 GMT'),20770101000000);
  } finally {global.Date=NativeDate;}
});
