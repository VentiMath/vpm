'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {parseMath,renderMath}=require('../index.cjs'),{layout}=require('../layout.cjs');
const size=tex=>layout(parseMath(tex));
const width=tex=>size(tex).w;
const height=tex=>{const b=size(tex);return b.h+b.d};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
test('punctuation, operators and explicit space preserve unary signs',()=>{
 for(const prefix of ['(3,','x,\\quad ','\\sin ','\\quad ','=\\,'])close(width(prefix+'-4'),width(prefix+'{-}4'));
 assert.ok(width('x-4')>width('x{-}4'));
 for(const op of ['\\circ','\\setminus'])close(width('f'+op+' g')-width('f{'+op+'}g'),.444);
 close(width('a:b')-width('a{\\mathord{:}}b'),.556);
 assert.ok(width('a\\colon b')<width('a:b'));
});
test('table row dimensions affect placement and never become cell content',()=>{
 for(const env of ['aligned','array','pmatrix']){
  const table=gap=>'\\begin{'+env+'}'+(env==='array'?'{c}':'')+'x\\\\'+gap+'y\\end{'+env+'}';
  const output=renderMath(table('[4pt]')).mathml;
  assert.match(output,/rowspacing="0.7em"/);
  assert.doesNotMatch(output.split('<annotation')[0],/pt|<mn>4/);
  close(height(table('[4pt]'))-height(table('')),.4);
  close(height(table('[-1pt]'))-height(table('')),-.1);
  assert.throws(()=>size(table('[65em]')),{code:'LIMIT'});
  assert.throws(()=>size(table('[-40em]')));
 }
});
test('equation cells use display fractions and a separate gap between alignment pairs',()=>{
 for(const name of ['aligned','gather','equation','split','align*']){
  const wrap=body=>'\\begin{'+name+'}'+body+'\\end{'+name+'}';
  close(width(wrap('\\frac12')),width(wrap('\\dfrac12')));
  assert.ok(width(wrap('\\frac12'))>width(wrap('\\tfrac12')));
 }
 assert.match(renderMath(String.raw`\begin{aligned}a&=b&c&=d\end{aligned}`).mathml,/columnspacing="0.35em 2em 0.35em"/);
});
test('macro expansion preserves control word boundaries on both sides of a parameter',()=>{
 close(width(String.raw`\newcommand{\f}[1]{\sin#1}\f{x}`),width('\\sin x'));
 close(width(String.raw`\newcommand{\f}[1]{#1x}\f{\sin}`),width('\\sin x'));
});
test('angle fences, middle delimiters, dot accents and comparisons render with semantics',()=>{
 const out=renderMath(String.raw`\left<\dot{x}\middle|\frac12\right>\ll y\gg z\propto a`);
 for(const c of ['⟨','|','⟩','≪','≫','∝'])assert.ok(out.mathml.includes(c));
 assert.match(out.mathml,/<mover/);
 assert.throws(()=>size('\\middle|'),{code:'TEX'});
});
