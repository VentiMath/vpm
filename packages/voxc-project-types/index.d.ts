// ESTree data as consumed by Rolldown. Offsets are always present. The
// parser can omit TS-only information when it parses a plain JS file.
export interface Span {
  start: number;
  end: number;
}
type At<K extends string> = Span & { type: K };
type Expr<K extends string> = At<K> & { expression: Expression };
type Decorated = { decorators?: Decorator[] };
type Annotation = { typeAnnotation?: TSTypeAnnotation | null };
type Binding = Decorated & Annotation & { optional?: boolean };
type Generic = { typeParameters?: TSTypeParameterDeclaration | null };
type Applied = { typeArguments?: TSTypeParameterInstantiation | null };
type Visibility = { accessibility?: "public" | "protected" | "private" | null };
type ValueKind = "type" | "value";
export type Program = At<"Program"> & {
  sourceType: "script" | "module";
  hashbang: Hashbang | null;
  body: Statement[];
};
export type Hashbang = At<"Hashbang"> & { value: string };
export type Identifier = At<"Identifier"> & Binding & { name: string };
export type IdentifierName = Identifier;
export type BindingIdentifier = Identifier;
export type IdentifierReference = Identifier;
export type LabelIdentifier = Identifier;
export type PrivateIdentifier = At<"PrivateIdentifier"> & { name: string };
type Constant<T> = At<"Literal"> & { value: T; raw: string };
export type BooleanLiteral = Constant<boolean>;
export type NullLiteral = Constant<null>;
export type NumericLiteral = Constant<number>;
export type StringLiteral = Constant<string>;
export type BigIntLiteral = Constant<bigint | null> & { bigint: string };
export type RegExpLiteral = Constant<RegExp | null> & {
  regex: { pattern: string; flags: string };
};
export type Literal =
  | StringLiteral
  | BooleanLiteral
  | NumericLiteral
  | NullLiteral
  | BigIntLiteral
  | RegExpLiteral;
export type Super = At<"Super">;
export type ThisExpression = At<"ThisExpression">;
export type MetaProperty = At<"MetaProperty"> & {
  meta: Identifier;
  property: Identifier;
};
export type Decorator = Expr<"Decorator">;
export type TemplateElement = At<"TemplateElement"> & {
  value: { raw: string; cooked: string | null };
  tail: boolean;
};
export type TemplateLiteral = At<"TemplateLiteral"> & {
  expressions: Expression[];
  quasis: TemplateElement[];
};
export type TaggedTemplateExpression = At<"TaggedTemplateExpression"> &
  Applied & { tag: Expression; quasi: TemplateLiteral };
export type SpreadElement = At<"SpreadElement"> & { argument: Expression };
export type ArrayExpression = At<"ArrayExpression"> & {
  elements: (Expression | SpreadElement | null)[];
};
export type ObjectExpression = At<"ObjectExpression"> & {
  properties: (ObjectProperty | ObjectMethodProperty | SpreadElement)[];
};
type Field = { key: Expression | PrivateIdentifier; computed: boolean };
type Pair<V> = At<"Property"> &
  Field & { value: V; shorthand: boolean; optional?: boolean };
export type ObjectProperty = Pair<Expression> & { kind: "init"; method: false };
export type ObjectMethodProperty = Pair<FunctionExpression> & {
  kind: "get" | "set" | "init";
  method: boolean;
};
export type BindingProperty = Pair<BindingPattern> & {
  kind: "init";
  method: false;
};
export type AssignmentTargetPropertyProperty = Pair<
  AssignmentTarget | AssignmentPattern
> & { kind: "init"; method: false };
export type AssignmentTargetProperty =
  | AssignmentTargetPropertyProperty
  | BindingProperty;
export type Property =
  | ObjectProperty
  | ObjectMethodProperty
  | AssignmentTargetProperty;
export type ArrayPattern = At<"ArrayPattern"> &
  Binding & { elements: (BindingPattern | MemberExpression | null)[] };
export type ObjectPattern = At<"ObjectPattern"> &
  Binding & { properties: (AssignmentTargetProperty | RestElement)[] };
export type AssignmentPattern = At<"AssignmentPattern"> &
  Binding & { left: AssignmentTarget; right: Expression };
export type RestElement = At<"RestElement"> &
  Binding & { argument: AssignmentTarget; value?: Expression | null };
export type AssignmentTargetRest = RestElement;
export type FormalParameterRest = RestElement;
export type BindingRestElement = RestElement;
export type BindingPattern =
  | Identifier
  | ObjectPattern
  | ArrayPattern
  | RestElement
  | AssignmentPattern;
export type AssignmentTarget =
  | Identifier
  | MemberExpression
  | ArrayPattern
  | ObjectPattern
  | TSAsExpression
  | TSTypeAssertion
  | TSNonNullExpression
  | TSSatisfiesExpression;
export type MemberExpression = At<"MemberExpression"> & {
  object: Expression;
  optional: boolean;
} & (
    | { computed: true; property: Expression }
    | { computed: false; property: Identifier | PrivateIdentifier }
  );
export type ChainExpression = At<"ChainExpression"> & {
  expression: CallExpression | MemberExpression | TSNonNullExpression;
};
type Invoke = Applied & {
  callee: Expression;
  arguments: (Expression | SpreadElement)[];
};
export type CallExpression = At<"CallExpression"> &
  Invoke & { optional: boolean };
export type NewExpression = At<"NewExpression"> & Invoke;
export type V8IntrinsicExpression = At<"V8IntrinsicExpression"> & {
  name: Identifier;
  arguments: (Expression | SpreadElement)[];
};
export type ParenthesizedExpression = Expr<"ParenthesizedExpression">;
export type SequenceExpression = At<"SequenceExpression"> & {
  expressions: Expression[];
};
export type ConditionalExpression = At<"ConditionalExpression"> & {
  test: Expression;
  consequent: Expression;
  alternate: Expression;
};
export type UpdateExpression = At<"UpdateExpression"> & {
  operator: "++" | "--";
  argument: AssignmentTarget;
  prefix: boolean;
};
export type UnaryExpression = At<"UnaryExpression"> & {
  operator: "+" | "-" | "!" | "~" | "void" | "typeof" | "delete";
  argument: Expression;
  prefix: true;
};
export type BinaryOperator =
  | "=="
  | "!="
  | "==="
  | "!=="
  | "<"
  | "<="
  | ">"
  | ">="
  | "in"
  | "instanceof"
  | "<<"
  | ">>"
  | ">>>"
  | "+"
  | "-"
  | "*"
  | "/"
  | "%"
  | "**"
  | "|"
  | "^"
  | "&";
export type BinaryExpression = At<"BinaryExpression"> & {
  operator: BinaryOperator;
  left: Expression | PrivateIdentifier;
  right: Expression;
};
export type LogicalExpression = At<"LogicalExpression"> & {
  operator: "&&" | "||" | "??";
  left: Expression;
  right: Expression;
};
export type AssignmentExpression = At<"AssignmentExpression"> & {
  operator:
    | "="
    | "+="
    | "-="
    | "*="
    | "/="
    | "**="
    | "%="
    | "<<="
    | ">>="
    | ">>>="
    | "&="
    | "^="
    | "|="
    | "&&="
    | "||="
    | "??=";
  left: AssignmentTarget;
  right: Expression;
};
export type AwaitExpression = At<"AwaitExpression"> & { argument: Expression };
export type YieldExpression = At<"YieldExpression"> & {
  argument: Expression | null;
  delegate: boolean;
};
export type Expression =
  | Identifier
  | Literal
  | MetaProperty
  | ThisExpression
  | Super
  | ArrayExpression
  | ObjectExpression
  | FunctionExpression
  | ClassExpression
  | ArrowFunctionExpression
  | TemplateLiteral
  | TaggedTemplateExpression
  | MemberExpression
  | NewExpression
  | CallExpression
  | ParenthesizedExpression
  | ConditionalExpression
  | UpdateExpression
  | UnaryExpression
  | BinaryExpression
  | LogicalExpression
  | AssignmentExpression
  | AwaitExpression
  | YieldExpression
  | SequenceExpression
  | ChainExpression
  | ImportExpression
  | TSAsExpression
  | TSSatisfiesExpression
  | TSNonNullExpression
  | TSTypeAssertion
  | TSInstantiationExpression
  | JSXElement
  | JSXFragment
  | V8IntrinsicExpression;

// Declarations and executable statements
export type VariableDeclarator = At<"VariableDeclarator"> & {
  id: BindingPattern;
  init: Expression | null;
  definite?: boolean;
};
export type VariableDeclaration = At<"VariableDeclaration"> & {
  kind: "let" | "const" | "var" | "using" | "await using";
  declarations: VariableDeclarator[];
  declare?: boolean;
};
export type FormalParameter = BindingPattern | TSParameterProperty;
type Callable = Generic & {
  params: FormalParameter[];
  returnType?: TSTypeAnnotation | null;
};
type Procedure = Callable & {
  async: boolean;
  id: Identifier | null;
  generator: boolean;
  declare?: boolean;
  expression: false;
};
export type FunctionDeclaration = At<"FunctionDeclaration"> &
  Procedure & { body: BlockStatement | null };
export type FunctionExpression = At<"FunctionExpression"> &
  Procedure & { body: BlockStatement | null };
export type Function = FunctionExpression | FunctionDeclaration;
export type ArrowFunctionExpression = At<"ArrowFunctionExpression"> &
  Callable & { id: null; generator: false; async: boolean } & (
    | { expression: true; body: Expression }
    | { expression: false; body: BlockStatement }
  );
type ClassShape = Decorated &
  Generic & {
    id: Identifier | null;
    superClass: Expression | null;
    body: ClassBody;
    superTypeArguments?: TSTypeParameterInstantiation | null;
    abstract?: boolean;
    declare?: boolean;
    implements?: TSClassImplements[];
  };
export type ClassDeclaration = At<"ClassDeclaration"> & ClassShape;
export type ClassExpression = At<"ClassExpression"> & ClassShape;
export type Class = ClassDeclaration | ClassExpression;
export type ClassBody = At<"ClassBody"> & {
  body: (
    | MethodDefinition
    | PropertyDefinition
    | StaticBlock
    | AccessorProperty
  )[];
};
type ClassField = Decorated &
  Field &
  Visibility & {
    static: boolean;
    optional?: boolean;
    override?: boolean;
    abstract?: boolean;
  };
export type MethodDefinition = At<"MethodDefinition"> &
  ClassField & {
    kind: "method" | "constructor" | "get" | "set";
    value: FunctionExpression;
  };
export type PropertyDefinition = At<"PropertyDefinition"> &
  ClassField &
  Annotation & {
    value: Expression | null;
    declare?: boolean;
    definite?: boolean;
    readonly?: boolean;
  };
export type AccessorProperty = At<"AccessorProperty"> &
  ClassField &
  Annotation & { value: Expression | null; definite?: boolean };
export type StaticBlock = At<"StaticBlock"> & { body: Statement[] };
export type BlockStatement = At<"BlockStatement"> & { body: Statement[] };
export type ExpressionStatement = Expr<"ExpressionStatement"> & {
  directive?: string;
};
export type DebuggerStatement = At<"DebuggerStatement">;
export type EmptyStatement = At<"EmptyStatement">;
export type ReturnStatement = At<"ReturnStatement"> & {
  argument: Expression | null;
};
export type ThrowStatement = At<"ThrowStatement"> & { argument: Expression };
export type TryStatement = At<"TryStatement"> & {
  block: BlockStatement;
  handler: CatchClause | null;
  finalizer: BlockStatement | null;
};
export type CatchClause = At<"CatchClause"> & {
  param: BindingPattern | null;
  body: BlockStatement;
};
export type IfStatement = At<"IfStatement"> & {
  test: Expression;
  consequent: Statement;
  alternate: Statement | null;
};
export type SwitchStatement = At<"SwitchStatement"> & {
  discriminant: Expression;
  cases: SwitchCase[];
};
export type SwitchCase = At<"SwitchCase"> & {
  test: Expression | null;
  consequent: Statement[];
};
export type ForStatement = At<"ForStatement"> & {
  init: VariableDeclaration | Expression | null;
  test: Expression | null;
  update: Expression | null;
  body: Statement;
};
type Iteration = {
  left: VariableDeclaration | AssignmentTarget;
  right: Expression;
  body: Statement;
};
export type ForOfStatement = At<"ForOfStatement"> &
  Iteration & { await: boolean };
export type ForInStatement = At<"ForInStatement"> & Iteration;
export type WithStatement = At<"WithStatement"> & {
  object: Expression;
  body: Statement;
};
export type LabeledStatement = At<"LabeledStatement"> & {
  label: LabelIdentifier;
  body: Statement;
};
export type ContinueStatement = At<"ContinueStatement"> & {
  label: LabelIdentifier | null;
};
export type BreakStatement = At<"BreakStatement"> & {
  label: LabelIdentifier | null;
};
export type DoWhileStatement = At<"DoWhileStatement"> & {
  test: Expression;
  body: Statement;
};
export type WhileStatement = At<"WhileStatement"> & {
  test: Expression;
  body: Statement;
};
export type Declaration =
  | VariableDeclaration
  | FunctionDeclaration
  | ClassDeclaration
  | TSInterfaceDeclaration
  | TSTypeAliasDeclaration
  | TSEnumDeclaration
  | TSModuleDeclaration
  | TSImportEqualsDeclaration
  | TSGlobalDeclaration;
export type Statement =
  | Declaration
  | ExpressionStatement
  | BlockStatement
  | DebuggerStatement
  | EmptyStatement
  | ReturnStatement
  | ThrowStatement
  | TryStatement
  | IfStatement
  | SwitchStatement
  | ForStatement
  | ForInStatement
  | ForOfStatement
  | WithStatement
  | LabeledStatement
  | ContinueStatement
  | BreakStatement
  | DoWhileStatement
  | WhileStatement
  | ImportDeclaration
  | ExportAllDeclaration
  | ExportNamedDeclaration
  | ExportDefaultDeclaration
  | TSExportAssignment
  | TSNamespaceExportDeclaration;

// Static and dynamic module edges
type ExternalName = Identifier | StringLiteral;
type Phase = { phase?: "source" | "defer" | null };
export type ImportExpression = At<"ImportExpression"> &
  Phase & { source: Expression; options: Expression | null };
export type ImportAttribute = At<"ImportAttribute"> & {
  key: ExternalName;
  value: StringLiteral;
};
export type ImportDefaultSpecifier = At<"ImportDefaultSpecifier"> & {
  local: Identifier;
};
export type ImportNamespaceSpecifier = At<"ImportNamespaceSpecifier"> & {
  local: Identifier;
};
export type ImportSpecifier = At<"ImportSpecifier"> & {
  local: Identifier;
  imported: ExternalName;
  importKind?: ValueKind;
};
export type ImportDeclaration = At<"ImportDeclaration"> &
  Phase & {
    source: StringLiteral;
    specifiers: (
      | ImportSpecifier
      | ImportDefaultSpecifier
      | ImportNamespaceSpecifier
    )[];
    attributes: ImportAttribute[];
    importKind?: ValueKind;
  };
export type ExportSpecifier = At<"ExportSpecifier"> & {
  local: ExternalName;
  exported: ExternalName;
  exportKind?: ValueKind;
};
export type ExportAllDeclaration = At<"ExportAllDeclaration"> & {
  source: StringLiteral;
  exported: ExternalName | null;
  attributes: ImportAttribute[];
  exportKind?: ValueKind;
};
export type ExportDefaultDeclaration = At<"ExportDefaultDeclaration"> & {
  declaration: Declaration | Expression;
  exportKind?: ValueKind;
};
export type ExportNamedDeclaration = At<"ExportNamedDeclaration"> & {
  source: StringLiteral | null;
  specifiers: ExportSpecifier[];
  declaration: Declaration | null;
  attributes: ImportAttribute[];
  exportKind?: ValueKind;
};

// JSX trees keep source names separate from JavaScript expressions.
export type JSXIdentifier = At<"JSXIdentifier"> & { name: string };
export type JSXMemberExpression = At<"JSXMemberExpression"> & {
  object: JSXMemberExpression | JSXIdentifier | ThisExpression;
  property: JSXIdentifier;
};
export type JSXNamespacedName = At<"JSXNamespacedName"> & {
  namespace: JSXIdentifier;
  name: JSXIdentifier;
};
type JSXName =
  | JSXIdentifier
  | JSXMemberExpression
  | JSXNamespacedName
  | ThisExpression;
export type JSXOpeningElement = At<"JSXOpeningElement"> &
  Applied & {
    name: JSXName;
    attributes: (JSXAttribute | JSXSpreadAttribute)[];
    selfClosing: boolean;
  };
export type JSXClosingElement = At<"JSXClosingElement"> & { name: JSXName };
export type JSXOpeningFragment = At<"JSXOpeningFragment">;
export type JSXClosingFragment = At<"JSXClosingFragment">;
export type JSXAttribute = At<"JSXAttribute"> & {
  name: JSXIdentifier | JSXNamespacedName;
  value:
    | StringLiteral
    | JSXExpressionContainer
    | JSXElement
    | JSXFragment
    | null;
};
export type JSXSpreadAttribute = At<"JSXSpreadAttribute"> & {
  argument: Expression;
};
export type JSXText = At<"JSXText"> & { value: string; raw: string };
export type JSXEmptyExpression = At<"JSXEmptyExpression">;
export type JSXExpressionContainer = At<"JSXExpressionContainer"> & {
  expression: Expression | JSXEmptyExpression;
};
export type JSXSpreadChild = Expr<"JSXSpreadChild">;
export type JSXChild =
  | JSXText
  | JSXExpressionContainer
  | JSXSpreadChild
  | JSXFragment
  | JSXElement;
export type JSXElement = At<"JSXElement"> & {
  openingElement: JSXOpeningElement;
  closingElement: JSXClosingElement | null;
  children: JSXChild[];
};
export type JSXFragment = At<"JSXFragment"> & {
  openingFragment: JSXOpeningFragment;
  closingFragment: JSXClosingFragment;
  children: JSXChild[];
};

// Type positions and declarations
export type TSAnyKeyword = At<"TSAnyKeyword">;
export type TSBigIntKeyword = At<"TSBigIntKeyword">;
export type TSBooleanKeyword = At<"TSBooleanKeyword">;
export type TSIntrinsicKeyword = At<"TSIntrinsicKeyword">;
export type TSNeverKeyword = At<"TSNeverKeyword">;
export type TSNullKeyword = At<"TSNullKeyword">;
export type TSNumberKeyword = At<"TSNumberKeyword">;
export type TSObjectKeyword = At<"TSObjectKeyword">;
export type TSStringKeyword = At<"TSStringKeyword">;
export type TSSymbolKeyword = At<"TSSymbolKeyword">;
export type TSUndefinedKeyword = At<"TSUndefinedKeyword">;
export type TSUnknownKeyword = At<"TSUnknownKeyword">;
export type TSVoidKeyword = At<"TSVoidKeyword">;
export type TSThisType = At<"TSThisType">;
export type TSThisParameter = Identifier & { name: "this" };
export type TSIndexSignatureName = Identifier & {
  typeAnnotation: TSTypeAnnotation;
};
export type TSQualifiedName = At<"TSQualifiedName"> & {
  left: TSTypeName;
  right: Identifier;
};
export type TSTypeName = Identifier | TSQualifiedName;
type Annotated = { typeAnnotation: TSType };
export type TSAsExpression = Expr<"TSAsExpression"> & Annotated;
export type TSSatisfiesExpression = Expr<"TSSatisfiesExpression"> & Annotated;
export type TSTypeAssertion = Expr<"TSTypeAssertion"> & Annotated;
export type TSInstantiationExpression = Expr<"TSInstantiationExpression"> & {
  typeArguments: TSTypeParameterInstantiation;
};
export type TSNonNullExpression = Expr<"TSNonNullExpression">;
export type TSTypeAnnotation = At<"TSTypeAnnotation"> & Annotated;
export type TSTypeReference = At<"TSTypeReference"> &
  Applied & { typeName: TSTypeName };
export type TSTypeQuery = At<"TSTypeQuery"> &
  Applied & { exprName: TSTypeName | TSImportType };
export type TSImportType = At<"TSImportType"> &
  Applied & {
    source: StringLiteral;
    options: ObjectExpression | null;
    qualifier: TSTypeName | null;
  };
export type TSTypeParameter = At<"TSTypeParameter"> & {
  name: Identifier;
  constraint: TSType | null;
  default: TSType | null;
  in: boolean;
  out: boolean;
  const: boolean;
};
export type TSTypeParameterDeclaration = At<"TSTypeParameterDeclaration"> & {
  params: TSTypeParameter[];
};
export type TSTypeParameterInstantiation =
  At<"TSTypeParameterInstantiation"> & { params: TSType[] };
export type TSTypePredicate = At<"TSTypePredicate"> & {
  parameterName: Identifier | TSThisType;
  asserts: boolean;
  typeAnnotation: TSTypeAnnotation | null;
};
export type TSTypeAliasDeclaration = At<"TSTypeAliasDeclaration"> &
  Generic &
  Annotated & { id: Identifier; declare: boolean };
export type TSArrayType = At<"TSArrayType"> & { elementType: TSType };
export type TSNamedTupleMember = At<"TSNamedTupleMember"> & {
  label: Identifier;
  elementType: TSType;
  optional: boolean;
};
export type TSOptionalType = At<"TSOptionalType"> & Annotated;
export type TSRestType = At<"TSRestType"> & Annotated;
export type TSTupleType = At<"TSTupleType"> & { elementTypes: TSType[] };
export type TSParenthesizedType = At<"TSParenthesizedType"> & Annotated;
export type TSTypeOperator = At<"TSTypeOperator"> &
  Annotated & { operator: "keyof" | "readonly" | "unique" };
export type TSIndexedAccessType = At<"TSIndexedAccessType"> & {
  objectType: TSType;
  indexType: TSType;
};
export type TSConditionalType = At<"TSConditionalType"> & {
  checkType: TSType;
  extendsType: TSType;
  trueType: TSType;
  falseType: TSType;
};
export type TSInferType = At<"TSInferType"> & {
  typeParameter: TSTypeParameter;
};
export type TSUnionType = At<"TSUnionType"> & { types: TSType[] };
export type TSIntersectionType = At<"TSIntersectionType"> & { types: TSType[] };
export type TSLiteralType = At<"TSLiteralType"> & {
  literal: Literal | UnaryExpression | TemplateLiteral;
};
export type TSTemplateLiteralType = At<"TSTemplateLiteralType"> & {
  quasis: TemplateElement[];
  types: TSType[];
};
export type TSFunctionType = At<"TSFunctionType"> &
  Callable & { returnType: TSTypeAnnotation };
export type TSConstructorType = At<"TSConstructorType"> &
  Callable & { abstract: boolean; returnType: TSTypeAnnotation };
type Modifier = "+" | "-" | boolean | null;
export type TSMappedType = At<"TSMappedType"> & {
  key: Identifier;
  constraint: TSType;
  nameType: TSType | null;
  typeAnnotation: TSType | null;
  optional: Modifier;
  readonly: Modifier;
};
export type JSDocUnknownType = At<"JSDocUnknownType">;
export type JSDocNullableType = At<"JSDocNullableType"> &
  Annotated & { postfix: boolean };
export type JSDocNonNullableType = At<"JSDocNonNullableType"> &
  Annotated & { postfix: boolean };
export type TSType =
  | TSAnyKeyword
  | TSBigIntKeyword
  | TSBooleanKeyword
  | TSIntrinsicKeyword
  | TSNeverKeyword
  | TSNullKeyword
  | TSNumberKeyword
  | TSObjectKeyword
  | TSStringKeyword
  | TSSymbolKeyword
  | TSUndefinedKeyword
  | TSUnknownKeyword
  | TSVoidKeyword
  | TSThisType
  | TSTypeReference
  | TSTypeQuery
  | TSImportType
  | TSTypePredicate
  | TSArrayType
  | TSTupleType
  | TSNamedTupleMember
  | TSOptionalType
  | TSRestType
  | TSParenthesizedType
  | TSTypeOperator
  | TSIndexedAccessType
  | TSConditionalType
  | TSInferType
  | TSUnionType
  | TSIntersectionType
  | TSLiteralType
  | TSTemplateLiteralType
  | TSFunctionType
  | TSConstructorType
  | TSMappedType
  | TSTypeLiteral
  | JSDocUnknownType
  | JSDocNullableType
  | JSDocNonNullableType;
export type TSParameterProperty = At<"TSParameterProperty"> &
  Visibility &
  Decorated & {
    parameter: BindingPattern;
    readonly: boolean;
    override: boolean;
    static?: boolean;
  };
export type TSCallSignatureDeclaration = At<"TSCallSignatureDeclaration"> &
  Callable;
export type TSConstructSignatureDeclaration =
  At<"TSConstructSignatureDeclaration"> & Callable;
export type TSIndexSignature = At<"TSIndexSignature"> &
  Visibility & {
    parameters: TSIndexSignatureName[];
    typeAnnotation: TSTypeAnnotation;
    readonly: boolean;
    static: boolean;
  };
type Signature = Field &
  Visibility & { optional: boolean; readonly: boolean; static: boolean };
export type TSMethodSignature = At<"TSMethodSignature"> &
  Signature &
  Callable & { kind: "method" | "get" | "set" };
export type TSPropertySignature = At<"TSPropertySignature"> &
  Signature &
  Annotation;
type TypeMember =
  | TSCallSignatureDeclaration
  | TSConstructSignatureDeclaration
  | TSIndexSignature
  | TSMethodSignature
  | TSPropertySignature;
export type TSTypeLiteral = At<"TSTypeLiteral"> & { members: TypeMember[] };
export type TSClassImplements = Expr<"TSClassImplements"> & Applied;
export type TSInterfaceHeritage = Expr<"TSInterfaceHeritage"> & Applied;
export type TSInterfaceBody = At<"TSInterfaceBody"> & { body: TypeMember[] };
export type TSInterfaceDeclaration = At<"TSInterfaceDeclaration"> &
  Generic & {
    id: Identifier;
    extends: TSInterfaceHeritage[];
    body: TSInterfaceBody;
    declare: boolean;
  };
export type TSEnumMember = At<"TSEnumMember"> & {
  id: Expression;
  initializer: Expression | null;
};
export type TSEnumBody = At<"TSEnumBody"> & { members: TSEnumMember[] };
export type TSEnumDeclaration = At<"TSEnumDeclaration"> & {
  id: Identifier;
  body: TSEnumBody;
  declare: boolean;
  const: boolean;
};
export type TSModuleBlock = At<"TSModuleBlock"> & { body: Statement[] };
export type TSModuleDeclaration = At<"TSModuleDeclaration"> & {
  id: ExternalName;
  body: TSModuleBlock | TSModuleDeclaration | null;
  kind: "module" | "namespace" | "global";
  declare: boolean;
  global: boolean;
};
export type TSGlobalDeclaration = At<"TSGlobalDeclaration"> & {
  body: TSModuleBlock;
  declare: boolean;
};
export type TSExportAssignment = Expr<"TSExportAssignment">;
export type TSNamespaceExportDeclaration =
  At<"TSNamespaceExportDeclaration"> & { id: Identifier };
export type TSExternalModuleReference = At<"TSExternalModuleReference"> & {
  expression: StringLiteral;
};
export type TSImportEqualsDeclaration = At<"TSImportEqualsDeclaration"> & {
  id: Identifier;
  importKind: ValueKind;
  moduleReference: TSTypeName | TSExternalModuleReference;
};
export type Node =
  | Program
  | Statement
  | Expression
  | BindingPattern
  | TSType
  | TypeMember
  | JSXChild
  | ClassBody
  | MethodDefinition
  | PropertyDefinition
  | StaticBlock
  | AccessorProperty
  | Hashbang
  | PrivateIdentifier
  | Decorator
  | TemplateElement
  | Property
  | SpreadElement
  | VariableDeclarator
  | CatchClause
  | SwitchCase
  | ImportAttribute
  | ImportSpecifier
  | ImportDefaultSpecifier
  | ImportNamespaceSpecifier
  | ExportSpecifier
  | JSXName
  | JSXOpeningElement
  | JSXClosingElement
  | JSXOpeningFragment
  | JSXClosingFragment
  | JSXEmptyExpression
  | JSXAttribute
  | JSXSpreadAttribute
  | TSQualifiedName
  | TSTypeAnnotation
  | TSTypeParameter
  | TSTypeParameterDeclaration
  | TSTypeParameterInstantiation
  | TSParameterProperty
  | TSClassImplements
  | TSInterfaceHeritage
  | TSInterfaceBody
  | TSEnumMember
  | TSEnumBody
  | TSModuleBlock
  | TSExternalModuleReference;
