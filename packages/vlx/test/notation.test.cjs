'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');
const consumer =
  process.env.VPM_VLX_CONSUMER && createRequire(path.join(process.env.VPM_VLX_CONSUMER, 'package.json'));
const load = consumer
  ? (name = 'index') => consumer(name === 'index' ? 'vlx' : 'vlx/' + name)
  : require('../../../scripts/vlx-conformance/load.cjs');
const { createRenderer, renderDocument, renderMath, parseMath } = load();
const ink = (r) => r.svg.replace(/<title>[^<]*<\/title>/g, '');
const tex = String.raw;

test('Dirac notation keeps scalable delimiters, arguments and the original TeX', () => {
  for (const display of [false, true]) {
    for (const [input, marks] of [
      [tex`\ket p`, '|⟩'],
      [tex`\bra{p_i}`, '⟨|'],
      [tex`\braket{a|b}`, '⟨|⟩'],
    ]) {
      const out = renderMath(input, { display });
      assert.equal(out.tex, input);
      assert.equal(
        Array.from(out.mathml.matchAll(/<mo stretchy="true">(.)<\/mo>/g), (m) => m[1]).join(''),
        marks,
      );
      assert(out.mathml.includes('application/x-tex">' + input + '</annotation>'));
    }
    const geometry = (source) => {
      const { width, height, baseline, svg } = renderMath(source, { display });
      return [width, height, baseline, svg.match(/<path [^>]+>/g)];
    };
    assert.deepEqual(geometry(tex`\ket p`), geometry(tex`\ket{p}`));
    assert.match(renderMath(tex`\ket{p}_i`, { display }).mathml, /<msub><mrow>/);
  }
});

test('relations, binary operators, cardinals and accents retain distinct ink and semantics', () => {
  const marks = {
    hookrightarrow: '↪',
    aleph: 'ℵ',
    vDash: '⊨',
    Vdash: '⊩',
    smile: '⌣',
    coloneqq: '≔',
    coloneq: '≔',
    sqcup: '⊔',
    prec: '≺',
    amalg: '⨿',
    supsetneq: '⊋',
    dotsm: '⋯',
    rightrightarrows: '⇉',
    mapsfrom: '↤',
    smallsetminus: '∖',
    nexists: '∄',
  };
  const seen = new Set();
  for (const [cmd, ch] of Object.entries(marks)) {
    const out = renderMath('\\' + cmd);
    assert(out.mathml.includes('>' + ch + '<'), cmd);
    assert.match(out.svg, /<path /);
    seen.add(ink(out));
  }
  assert.equal(seen.size, new Set(Object.values(marks)).size);
  assert.match(renderMath(tex`\check x`).mathml, /<mo>ˇ<\/mo>/);
  assert.match(renderMath(tex`\operatorname{\mathbf I}`).mathml, /mathvariant="bold"/);
  assert.equal(renderMath(tex`\vdotswithin{a=b}`).width, renderMath('a=b').width);
});

test('scripts, limits, differentials and two-sided arrow labels use the appropriate geometry', () => {
  for (const op of ['coprod', 'bigsqcup', 'Pr']) {
    const input = '\\' + op + '_a^b';
    assert.match(renderMath(input).mathml, /<msubsup>/);
    assert.match(renderMath(input, { display: true }).mathml, /<munderover>/);
  }
  const out = renderMath(tex`\oint_a^b \pdv{f}{x}\odif x`, { display: true });
  assert.match(out.mathml, /<msubsup><mo>∮/);
  assert.match(out.mathml, /<mfrac>.*∂.*f.*∂.*x.*<\/mfrac>/);
  assert.match(
    renderMath(tex`\varprojlim_i+\varinjlim_j`).mathml,
    /accentunder="true".*←.*accentunder="true".*→/,
  );
  for (const cmd of ['xmapsto', 'xhookrightarrow', 'xleftarrow', 'xrightarrow']) {
    const arrow = renderMath('\\' + cmd + '[g]{h}');
    assert.match(arrow.mathml, /<munderover>.*<mi>g.*<mi>h.*<\/munderover>/);
    assert(arrow.width < renderMath('\\' + cmd + '[abcdefgh]{h}').width);
  }
});

test('array spans, partial rulings and intertext preserve cells and numbering', () => {
  const table = tex`\begin{array}{cc}\multirow{2}{*}{$T$}&a\\\cline{2-2}&b\end{array}`;
  const out = renderMath(table);
  assert.match(out.mathml, /<mtd rowspan="2">/);
  assert.equal(out.mathml.match(/<mtd\b/g).length, 3);
  assert.notEqual(ink(out), ink(renderMath(table.replace(tex`\cline{2-2}`, ''))));
  assert(renderMath(table.replace('{cc}', tex`{cc}\renewcommand{\arraystretch}{2}`)).height > out.height);
  const source = tex`\begin{alignat}{1}x&=y\\\intertext{then}z&=w\end{alignat}`;
  const doc = renderDocument(source);
  assert.deepEqual(
    doc.equations.map((e) => e.number),
    [1, 2],
  );
  assert.match(doc.html, /columnspan="2".*then/);
  const single = tex`\begin{equation}x=1\label{a}\end{equation}`;
  assert.deepEqual(parseMath(single).children[0].labels, ['a']);
  assert.equal(ink(renderMath(single)), ink(renderMath(single.replace(tex`\label{a}`, ''))));
});

test('external references use only caller-owned plain text, independent per edition and output', async () => {
  const engine = createRenderer(),
    key = 'thm:part',
    input = tex`\text{By \Cref{thm:part}}`;
  const referenceText = { [key]: 'Result <4>' },
    options = { referenceText };
  assert.match(engine.renderMath(input, options).mathml, /Result &lt;4&gt;/);
  referenceText[key] = 'Result 5';
  for (const job of [
    engine.renderMath(input, options),
    engine.renderText('$' + input + '$', options),
    renderDocument('$' + input + '$', options),
  ]) {
    assert.match(job.html, /Result 5/);
    assert(!job.html.includes('Result &lt;4&gt;'));
  }
  const page = { statement: '$' + input + '$', referenceText };
  const { renderProblemPng } = load('problem');
  assert(renderProblemPng(page).length);
  const png = async () => (await load('png').renderPng(engine, input, options)).data;
  const before = await png();
  referenceText[key] = 'Result 6';
  assert.notDeepEqual(await png(), before);
  for (const missing of [undefined, {}, Object.create(referenceText)])
    assert.throws(() => engine.renderMath(input, { referenceText: missing }), {
      code: 'UNDEFINED_REFERENCE',
    });
  for (const label of [null, '', 'a\nb', 3, 'x'.repeat(257)])
    assert.throws(() => engine.renderMath(input, { referenceText: { [key]: label } }), { code: 'TEX' });
  assert.throws(() => engine.renderMath(input.repeat(65), { referenceText: { [key]: 'x'.repeat(256) } }), {
    code: 'LIMIT',
  });
});

test('wire diagrams and two-cells share labelled vector, accessible and raster paths', async () => {
  const diagram = tex`\Qcircuit @C=.6em {
 \lstick{\ket0}&\gate{H}&\ctrl{1}&\multigate{1}{U}&\meter\\
 \lstick{\ket1}&\qw&\targ&\ghost{U}&\qw}`;
  const two = tex`\xymatrix@C+2pc{A\rtwocell<4>^{F}_{G}{\alpha}&B}`;
  for (const input of [diagram, two]) {
    const out = renderMath(input, { display: true });
    assert.equal(out.tex, input);
    assert.doesNotMatch(out.svg, /<(?:image|foreignObject)\b/);
    assert.match(out.svg, / Q /);
    const { data } = await load('png').renderPng(createRenderer(), input, { display: true });
    assert.equal(data[0], 137);
    if (input === diagram) {
      assert.match(out.mathml, /Control to wire 2.*Gate on wires 1 to 2.*Measure.*Target/);
      assert.equal(out.svg.match(/<ellipse /g).length, 2);
    } else assert.match(out.mathml, /⇓.*α.*→.*G.*→.*F/);
  }
});

test('unresolved, unbounded and structurally misleading notation stays an error', () => {
  for (const bad of [
    tex`\ket`,
    tex`\pdv[3]{f}{x}`,
    tex`\xrightarrow[oops`,
    tex`\label{outside}`,
    tex`\begin{equation}x\over y\label{outside}\end{equation}`,
    tex`\newcommand{\Cref}{wrong}\Cref{a}`,
    tex`\begin{equation}x\label{a}\label{a}\end{equation}`,
    tex`\begin{alignat*}{1}a&b&c\end{alignat*}`,
    tex`\begin{align}x\\\intertext{no next row}\end{align}`,
    tex`\begin{array}{cc}\multirow{2}{*}{a}&b\\c&d\end{array}`,
    tex`\begin{array}{cc}a&b\\\cline{1-3}c&d\end{array}`,
    tex`\begin{array}{c}\renewcommand{\unknown}{2}x\end{array}`,
    tex`\Qcircuit{\ctrl{1}}`,
    tex`\Qcircuit{\ghost{U}}`,
    tex`\Qcircuit{\multigate{1}{G}\\\ghost{H}}`,
    tex`\Qcircuit @C=99em {\qw}`,
    tex`\Qcircuit{\unknown}`,
    tex`\xymatrix{A&B}`,
    '\\Qcircuit{' + Array(33).fill('\\qw').join('&') + '}',
  ])
    assert.throws(() => renderMath(bad), { code: 'TEX' }, bad);
});
