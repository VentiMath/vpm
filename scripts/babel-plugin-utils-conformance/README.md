# Babel plugin declarations

Install the pinned test controls with npm ci in this directory. Run
compare.cjs with Node and Bun. The comparison injects
[vbabel-helper-plugin-utils](../../packages/vbabel-helper-plugin-utils)
into the installed plugin and preset factories, including the inherited
TypeScript syntax and transform plugins. Each reference runs the same cases.

The tests exercise 96 factory calls and compare generated code and source
map mappings for 35 JSX, TS and TSX transforms against each of 7.28.6,
7.29.7 and 7.29.17. The application resolves the first two through its
React and code transformation tools. Its Vite configuration normally uses
the automatic JSX runtime. The JSX self and source plugins exercise the
classic development path for compatibility.

The regression probe uses a frozen host with inherited version checks
and a hidden field. All three references lose both when filling missing
methods. VPM retains them. Real project builds with complete APIs bypass
the fallback.

The isolated benchmark invokes the installed factories with plugin or
preset API objects obtained from Babel core 7.29.0. It excludes module
loading, traversal and code generation. The preset host lacks assumption
support and exercises the compatibility path.
