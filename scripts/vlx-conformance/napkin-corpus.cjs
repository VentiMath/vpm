'use strict';
// Synthetic minimal forms of the Napkin integration report; no book content.
module.exports=[['implication',String.raw`a \implies b`],['conjunction',String.raw`\bigwedge_{i=1}^{n}x_i`],['disjunction',String.raw`\bigvee_{i=1}^{n}x_i`],
 ['fraktur subscript',String.raw`A_\mathfrak p+\mathfrak p_i`],
 ['fraktur capitals',String.raw`\mathfrak{ABCDEFGHIJKLMNOPQRSTUVWXYZ}`],
 ['fraktur lowercase',String.raw`\mathfrak{abcdefghijklmnopqrstuvwxyz}`],
 ['fraktur group',String.raw`\mathfrak{CHIRZpq}`],
 ['fraktur restriction',String.raw`f_{\mathfrak P}\bgroup\restriction_{K}\egroup \twoheadrightarrow \mathfrak q`],
 ['normal subgroup',String.raw`H\trianglelefteq G`],
 ['states',String.raw`\bra p A \ket q=\braket{a|b}`],
 ['relations',String.raw`\aleph_0\prec x\hookrightarrow y\Vdash z\vDash a\smile b`],
 ['calculus',String.raw`\oint_C \pdv{g}{x}\odif x`],
 ['arrows',String.raw`a\xhookrightarrow[i]{f} b\xmapsto{g} c\xleftarrow[h]{k}d`],
 ['limits',String.raw`\varprojlim_i A_i+\varinjlim_j B_j+\coprod_x\check{x}`],
 ['rule',String.raw`\begin{array}{cc}\multirow{2}{*}{$x$}&a\\\cline{2-2}&b\end{array}`],
 ['aligned prose',String.raw`\begin{alignat*}{1}a&=1\\\intertext{and}b&=2\end{alignat*}`],
 ['two-cell',String.raw`\xymatrix@C+2pc{A\rtwocell<4>^{f}_{g}{\alpha}&B}`],
 ['wires',String.raw`\Qcircuit @C=.7em { \lstick{\ket0}&\gate{M}&\ctrl{1}&\meter\\\lstick{\ket1}&\qw&\targ&\qw }`],
];
