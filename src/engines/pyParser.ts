/* Python 3 subset: tokenizer + recursive-descent parser -> AST.
   Covers the GDPT / SGK Tin học 10 syllabus plus common extras (classes, comprehensions, f-strings, try/except). */

export class PySyntaxError extends Error {
  kind: "SyntaxError" | "IndentationError";
  line: number;
  constructor(message: string, line: number, kind: "SyntaxError" | "IndentationError" = "SyntaxError") {
    super(message);
    this.kind = kind;
    this.line = line;
  }
}

export interface Param {
  name: string;
  kind: "pos" | "vararg" | "kwonly" | "kwarg";
  def?: Expr;
}

export interface Arg {
  k: "pos" | "kw" | "star" | "dstar";
  name?: string;
  e: Expr;
}

export interface FPart {
  lit?: string;
  e?: Expr;
  conv?: string;
  spec?: FPart[];
  label?: string;
}

export interface CompGen {
  target: Expr;
  iter: Expr;
  ifs: Expr[];
}

export type Expr = { line: number } & (
  | { t: "num"; v: bigint | number }
  | { t: "str"; v: string }
  | { t: "fstr"; parts: FPart[] }
  | { t: "name"; id: string }
  | { t: "const"; v: boolean | null }
  | { t: "list"; items: Expr[] }
  | { t: "tuple"; items: Expr[] }
  | { t: "set"; items: Expr[] }
  | { t: "dict"; keys: (Expr | null)[]; vals: Expr[] }
  | { t: "bin"; op: string; l: Expr; r: Expr }
  | { t: "un"; op: string; e: Expr }
  | { t: "bool"; op: "and" | "or"; l: Expr; r: Expr }
  | { t: "cmp"; first: Expr; ops: string[]; rest: Expr[] }
  | { t: "call"; f: Expr; args: Arg[] }
  | { t: "attr"; o: Expr; name: string }
  | { t: "sub"; o: Expr; idx: Expr }
  | { t: "slice"; lo: Expr | null; hi: Expr | null; st: Expr | null }
  | { t: "ifx"; c: Expr; a: Expr; b: Expr }
  | { t: "lambda"; params: Param[]; body: Expr }
  | { t: "comp"; kind: "list" | "set" | "dict" | "gen"; elt: Expr; val?: Expr; gens: CompGen[] }
  | { t: "star"; e: Expr }
  | { t: "walrus"; name: string; e: Expr }
  | { t: "yield"; e: Expr | null }
);

export interface Handler {
  type: Expr | null;
  name: string | null;
  body: Stmt[];
}

export type Stmt = { line: number } & (
  | { t: "expr"; e: Expr }
  | { t: "assign"; targets: Expr[]; value: Expr }
  | { t: "aug"; target: Expr; op: string; value: Expr }
  | { t: "ann"; target: Expr; value: Expr | null }
  | { t: "if"; cond: Expr; body: Stmt[]; orelse: Stmt[] }
  | { t: "while"; cond: Expr; body: Stmt[]; orelse: Stmt[] }
  | { t: "for"; target: Expr; iter: Expr; body: Stmt[]; orelse: Stmt[] }
  | { t: "def"; name: string; params: Param[]; body: Stmt[]; decos: Expr[]; locals?: Set<string>; isGen?: boolean }
  | { t: "return"; e: Expr | null }
  | { t: "break" }
  | { t: "continue" }
  | { t: "pass" }
  | { t: "global"; names: string[] }
  | { t: "nonlocal"; names: string[] }
  | { t: "import"; names: { name: string; as: string | null }[] }
  | { t: "from"; module: string; names: { name: string; as: string | null }[] | "*" }
  | { t: "try"; body: Stmt[]; handlers: Handler[]; orelse: Stmt[]; final: Stmt[] }
  | { t: "raise"; e: Expr | null; from: Expr | null }
  | { t: "assert"; cond: Expr; msg: Expr | null }
  | { t: "del"; targets: Expr[] }
  | { t: "class"; name: string; bases: Expr[]; body: Stmt[] }
  | { t: "with"; items: { e: Expr; as: Expr | null }[]; body: Stmt[] }
);

type TokKind = "num" | "str" | "fstr" | "name" | "op" | "nl" | "indent" | "dedent" | "eof";

interface Tok {
  k: TokKind;
  v: string;
  n?: bigint | number;
  raw?: boolean;
  line: number;
}

const KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "break", "class", "continue", "def", "del", "elif", "else", "except",
  "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise",
  "return", "try", "while", "with", "yield",
]);

const OPS3 = ["**=", "//=", ">>=", "<<=", "..."];
const OPS2 = ["==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "**", "//", "<<", ">>", "->", ":="];
const OPS1 = "+-*/%<>=()[]{},:.;&|^~@";

const ESC: Record<string, string> = { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', "0": "\0", a: "\x07", b: "\b", f: "\f", v: "\v" };

function unescape(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== "\\" || i + 1 >= s.length) {
      out += c;
      continue;
    }
    const d = s[i + 1];
    if (d === "\n") {
      i++;
      continue;
    }
    if (d === "x" && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 2, i + 4))) {
      out += String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16));
      i += 3;
      continue;
    }
    if (d === "u" && /^[0-9a-fA-F]{4}$/.test(s.slice(i + 2, i + 6))) {
      out += String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16));
      i += 5;
      continue;
    }
    if (d === "U" && /^[0-9a-fA-F]{8}$/.test(s.slice(i + 2, i + 10))) {
      out += String.fromCodePoint(parseInt(s.slice(i + 2, i + 10), 16));
      i += 9;
      continue;
    }
    if (d in ESC) {
      out += ESC[d];
      i++;
      continue;
    }
    out += "\\" + d;
    i++;
  }
  return out;
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  const text = src.replace(/\r\n?/g, "\n");
  const n = text.length;
  let i = 0;
  let line = 1;
  const indents = [0];
  const brackets: { c: string; line: number }[] = [];
  let atLineStart = true;

  const push = (k: TokKind, v: string, extra?: Partial<Tok>) => toks.push({ k, v, line, ...extra });

  while (i < n) {
    if (atLineStart && brackets.length === 0) {
      let col = 0;
      let j = i;
      while (j < n && (text[j] === " " || text[j] === "\t")) {
        col += text[j] === "\t" ? 8 - (col % 8) : 1;
        j++;
      }
      if (j >= n) {
        i = j;
        break;
      }
      if (text[j] === "\n") {
        i = j + 1;
        line++;
        continue;
      }
      if (text[j] === "#") {
        while (j < n && text[j] !== "\n") j++;
        i = j;
        continue;
      }
      const top = indents[indents.length - 1];
      if (col > top) {
        indents.push(col);
        push("indent", "");
      } else if (col < top) {
        while (indents[indents.length - 1] > col) {
          indents.pop();
          push("dedent", "");
        }
        if (indents[indents.length - 1] !== col) {
          throw new PySyntaxError("unindent does not match any outer indentation level", line, "IndentationError");
        }
      }
      i = j;
      atLineStart = false;
    }

    const c = text[i];
    if (c === "\n") {
      if (brackets.length === 0) {
        if (toks.length && toks[toks.length - 1].k !== "nl") push("nl", "");
        atLineStart = true;
      }
      i++;
      line++;
      continue;
    }
    if (c === " " || c === "\t") {
      i++;
      continue;
    }
    if (c === "#") {
      while (i < n && text[i] !== "\n") i++;
      continue;
    }
    if (c === "\\" && text[i + 1] === "\n") {
      i += 2;
      line++;
      continue;
    }

    // string literals (with optional prefix)
    const pm = /^([rRbBuUfF]{1,2})(?=["'])/.exec(text.slice(i, i + 3));
    if (c === '"' || c === "'" || pm) {
      const prefix = pm ? pm[1].toLowerCase() : "";
      let j = i + prefix.length;
      const q = text[j];
      const triple = text.slice(j, j + 3) === q.repeat(3);
      const startLine = line;
      j += triple ? 3 : 1;
      let body = "";
      let closed = false;
      while (j < n) {
        const ch = text[j];
        if (ch === "\\" && j + 1 < n) {
          body += ch + text[j + 1];
          if (text[j + 1] === "\n") line++;
          j += 2;
          continue;
        }
        if (triple ? text.slice(j, j + 3) === q.repeat(3) : ch === q) {
          j += triple ? 3 : 1;
          closed = true;
          break;
        }
        if (ch === "\n") {
          if (!triple) break;
          line++;
        }
        body += ch;
        j++;
      }
      if (!closed) {
        throw new PySyntaxError(
          triple ? `unterminated triple-quoted string literal (detected at line ${line})` : `unterminated string literal (detected at line ${startLine})`,
          startLine,
        );
      }
      const raw = prefix.includes("r");
      if (prefix.includes("f")) toks.push({ k: "fstr", v: body, raw, line: startLine });
      else toks.push({ k: "str", v: raw ? body : unescape(body), line: startLine });
      i = j;
      continue;
    }

    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(text[i + 1] ?? ""))) {
      const m = /^(0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:[0-9][0-9_]*)?\.?[0-9_]*(?:[eE][+-]?[0-9]+)?)/.exec(text.slice(i));
      const lit = m ? m[0] : c;
      const clean = lit.replace(/_/g, "");
      if (/^0[xXoObB]/.test(clean)) push("num", lit, { n: BigInt(clean) });
      else if (/[.eE]/.test(clean)) push("num", lit, { n: parseFloat(clean) });
      else push("num", lit, { n: BigInt(clean) });
      i += lit.length;
      if (/[A-Za-z_]/.test(text[i] ?? "")) throw new PySyntaxError("invalid decimal literal", line);
      continue;
    }

    if (/[A-Za-z_\u00C0-\uFFFF]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_\u00C0-\uFFFF]/.test(text[j])) j++;
      push("name", text.slice(i, j));
      i = j;
      continue;
    }

    const three = text.slice(i, i + 3);
    const two = text.slice(i, i + 2);
    let op = "";
    if (OPS3.includes(three)) op = three;
    else if (OPS2.includes(two)) op = two;
    else if (OPS1.includes(c)) op = c;
    else if (c === "!" ) throw new PySyntaxError("invalid syntax", line);
    else throw new PySyntaxError(`invalid character '${c}' (U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")})`, line);

    if (op === "(" || op === "[" || op === "{") brackets.push({ c: op, line });
    else if (op === ")" || op === "]" || op === "}") {
      const open = brackets.pop();
      if (!open) throw new PySyntaxError(`unmatched '${op}'`, line);
      const want = open.c === "(" ? ")" : open.c === "[" ? "]" : "}";
      if (want !== op) throw new PySyntaxError(`closing parenthesis '${op}' does not match opening parenthesis '${open.c}'`, line);
    }
    push("op", op);
    i += op.length;
  }

  if (brackets.length) {
    const b = brackets[brackets.length - 1];
    throw new PySyntaxError(`'${b.c}' was never closed`, b.line);
  }
  if (toks.length && toks[toks.length - 1].k !== "nl") push("nl", "");
  while (indents.length > 1) {
    indents.pop();
    push("dedent", "");
  }
  push("eof", "");
  return toks;
}

const AUG_OPS = new Set(["+=", "-=", "*=", "/=", "//=", "%=", "**=", "&=", "|=", "^=", "<<=", ">>="]);

class Parser {
  toks: Tok[];
  p = 0;
  constructor(toks: Tok[]) {
    this.toks = toks;
  }

  get tok(): Tok {
    return this.toks[this.p];
  }
  peek(o = 1): Tok {
    return this.toks[Math.min(this.p + o, this.toks.length - 1)];
  }
  isOp(v: string): boolean {
    const t = this.tok;
    return t.k === "op" && t.v === v;
  }
  isKw(v: string): boolean {
    const t = this.tok;
    return t.k === "name" && t.v === v;
  }
  err(msg = "invalid syntax", tok: Tok = this.tok): never {
    throw new PySyntaxError(msg, tok.line);
  }
  eatOp(v: string): boolean {
    if (this.isOp(v)) {
      this.p++;
      return true;
    }
    return false;
  }
  eatKw(v: string): boolean {
    if (this.isKw(v)) {
      this.p++;
      return true;
    }
    return false;
  }
  expectOp(v: string, msg?: string): void {
    if (!this.eatOp(v)) this.err(msg ?? `'${v}' expected`);
  }
  expectKw(v: string): void {
    if (!this.eatKw(v)) this.err(`expected '${v}'`);
  }
  ident(): string {
    const t = this.tok;
    if (t.k !== "name" || KEYWORDS.has(t.v)) this.err();
    this.p++;
    return t.v;
  }

  parseModule(): Stmt[] {
    const out: Stmt[] = [];
    while (this.tok.k !== "eof") {
      if (this.tok.k === "nl") {
        this.p++;
        continue;
      }
      if (this.tok.k === "indent") throw new PySyntaxError("unexpected indent", this.tok.line, "IndentationError");
      this.statement(out);
    }
    return out;
  }

  block(kw: string, kwLine: number): Stmt[] {
    if (!this.isOp(":")) this.err("expected ':'");
    this.p++;
    const body: Stmt[] = [];
    if (this.peek(0).k === "nl") {
      this.p++;
      if (this.peek(0).k !== "indent") {
        throw new PySyntaxError(`expected an indented block after ${kw} on line ${kwLine}`, this.peek(0).line, "IndentationError");
      }
      this.p++;
      while (this.peek(0).k !== "dedent" && this.peek(0).k !== "eof") {
        if (this.peek(0).k === "nl") {
          this.p++;
          continue;
        }
        if (this.peek(0).k === "indent") throw new PySyntaxError("unexpected indent", this.peek(0).line, "IndentationError");
        this.statement(body);
      }
      if (this.peek(0).k === "dedent") this.p++;
    } else {
      this.simpleLine(body);
    }
    return body;
  }

  statement(out: Stmt[]): void {
    const t = this.tok;
    if (t.k === "name") {
      switch (t.v) {
        case "if":
          out.push(this.ifStmt());
          return;
        case "while": {
          this.p++;
          const cond = this.testExpr();
          const body = this.block("'while' statement", t.line);
          const orelse = this.eatKw("else") ? this.block("'else' statement", t.line) : [];
          out.push({ t: "while", cond, body, orelse, line: t.line });
          return;
        }
        case "for": {
          this.p++;
          const target = this.targetList();
          this.expectKw("in");
          const iter = this.exprList();
          const body = this.block("'for' statement", t.line);
          const orelse = this.eatKw("else") ? this.block("'else' statement", t.line) : [];
          out.push({ t: "for", target, iter, body, orelse, line: t.line });
          return;
        }
        case "def":
          out.push(this.funcDef([]));
          return;
        case "class":
          out.push(this.classDef());
          return;
        case "try":
          out.push(this.tryStmt());
          return;
        case "with": {
          this.p++;
          const items: { e: Expr; as: Expr | null }[] = [];
          do {
            const e = this.testExpr();
            let as: Expr | null = null;
            if (this.eatKw("as")) as = this.targetAtom();
            items.push({ e, as });
          } while (this.eatOp(","));
          const body = this.block("'with' statement", t.line);
          out.push({ t: "with", items, body, line: t.line });
          return;
        }
        default:
      }
    }
    if (t.k === "op" && t.v === "@") {
      const decos: Expr[] = [];
      while (this.eatOp("@")) {
        decos.push(this.testExpr());
        if (this.tok.k === "nl") this.p++;
      }
      out.push(this.funcDef(decos));
      return;
    }
    this.simpleLine(out);
  }

  simpleLine(out: Stmt[]): void {
    for (;;) {
      out.push(this.simpleStmt());
      if (this.eatOp(";")) {
        if (this.tok.k === "nl") break;
        continue;
      }
      break;
    }
    if (this.tok.k === "nl") this.p++;
    else if (this.tok.k !== "eof" && this.tok.k !== "dedent") this.err();
  }

  ifStmt(): Stmt {
    const t = this.tok;
    this.p++;
    const cond = this.testExpr();
    const body = this.block(`'${t.v}' statement`, t.line);
    let orelse: Stmt[] = [];
    if (this.isKw("elif")) {
      orelse = [this.ifStmt()];
    } else if (this.isKw("else")) {
      const e = this.tok;
      this.p++;
      orelse = this.block("'else' statement", e.line);
    }
    return { t: "if", cond, body, orelse, line: t.line };
  }

  params(end: string): Param[] {
    const ps: Param[] = [];
    let kwOnly = false;
    while (!this.isOp(end)) {
      if (this.eatOp("**")) {
        ps.push({ name: this.ident(), kind: "kwarg" });
      } else if (this.eatOp("*")) {
        if (this.isOp(",")) kwOnly = true;
        else {
          ps.push({ name: this.ident(), kind: "vararg" });
          kwOnly = true;
        }
      } else if (this.eatOp("/")) {
        // positional-only marker: ignored
      } else {
        const name = this.ident();
        if (end === ")" && this.eatOp(":")) this.testExpr();
        const prm: Param = { name, kind: kwOnly ? "kwonly" : "pos" };
        if (this.eatOp("=")) prm.def = this.testExpr();
        ps.push(prm);
      }
      if (!this.eatOp(",")) break;
    }
    return ps;
  }

  funcDef(decos: Expr[]): Stmt {
    const t = this.tok;
    this.expectKw("def");
    const name = this.ident();
    this.expectOp("(");
    const params = this.params(")");
    this.expectOp(")");
    if (this.eatOp("->")) this.testExpr();
    const body = this.block("function definition", t.line);
    return { t: "def", name, params, body, decos, line: t.line };
  }

  classDef(): Stmt {
    const t = this.tok;
    this.p++;
    const name = this.ident();
    const bases: Expr[] = [];
    if (this.eatOp("(")) {
      while (!this.isOp(")")) {
        bases.push(this.testExpr());
        if (!this.eatOp(",")) break;
      }
      this.expectOp(")");
    }
    const body = this.block("class definition", t.line);
    return { t: "class", name, bases, body, line: t.line };
  }

  tryStmt(): Stmt {
    const t = this.tok;
    this.p++;
    const body = this.block("'try' statement", t.line);
    const handlers: Handler[] = [];
    let orelse: Stmt[] = [];
    let final: Stmt[] = [];
    while (this.isKw("except")) {
      const et = this.tok;
      this.p++;
      let type: Expr | null = null;
      let name: string | null = null;
      if (!this.isOp(":")) {
        type = this.testExpr();
        if (this.eatKw("as")) name = this.ident();
      }
      handlers.push({ type, name, body: this.block("'except' statement", et.line) });
    }
    if (this.isKw("else")) {
      const et = this.tok;
      this.p++;
      orelse = this.block("'else' statement", et.line);
    }
    if (this.isKw("finally")) {
      const et = this.tok;
      this.p++;
      final = this.block("'finally' statement", et.line);
    }
    if (!handlers.length && !final.length) throw new PySyntaxError("expected 'except' or 'finally' block", this.tok.line);
    return { t: "try", body, handlers, orelse, final, line: t.line };
  }

  dottedName(): string {
    let s = this.ident();
    while (this.eatOp(".")) s += "." + this.ident();
    return s;
  }

  simpleStmt(): Stmt {
    const t = this.tok;
    const line = t.line;
    if (t.k === "name") {
      switch (t.v) {
        case "pass":
          this.p++;
          return { t: "pass", line };
        case "break":
          this.p++;
          return { t: "break", line };
        case "continue":
          this.p++;
          return { t: "continue", line };
        case "return": {
          this.p++;
          const e = this.endOfSimple() ? null : this.exprList();
          return { t: "return", e, line };
        }
        case "global":
        case "nonlocal": {
          this.p++;
          const names = [this.ident()];
          while (this.eatOp(",")) names.push(this.ident());
          return { t: t.v, names, line } as Stmt;
        }
        case "import": {
          this.p++;
          const names: { name: string; as: string | null }[] = [];
          do {
            const name = this.dottedName();
            names.push({ name, as: this.eatKw("as") ? this.ident() : null });
          } while (this.eatOp(","));
          return { t: "import", names, line };
        }
        case "from": {
          this.p++;
          const module = this.dottedName();
          this.expectKw("import");
          if (this.eatOp("*")) return { t: "from", module, names: "*", line };
          const paren = this.eatOp("(");
          const names: { name: string; as: string | null }[] = [];
          do {
            if (paren && this.isOp(")")) break;
            const name = this.ident();
            names.push({ name, as: this.eatKw("as") ? this.ident() : null });
          } while (this.eatOp(","));
          if (paren) this.expectOp(")");
          return { t: "from", module, names, line };
        }
        case "raise": {
          this.p++;
          if (this.endOfSimple()) return { t: "raise", e: null, from: null, line };
          const e = this.testExpr();
          const from = this.eatKw("from") ? this.testExpr() : null;
          return { t: "raise", e, from, line };
        }
        case "assert": {
          this.p++;
          const cond = this.testExpr();
          const msg = this.eatOp(",") ? this.testExpr() : null;
          return { t: "assert", cond, msg, line };
        }
        case "del": {
          this.p++;
          const targets = [this.targetAtom()];
          while (this.eatOp(",")) targets.push(this.targetAtom());
          return { t: "del", targets, line };
        }
        case "print": {
          const nx = this.peek();
          if (nx.k === "str" || nx.k === "fstr" || nx.k === "num" || (nx.k === "name" && !KEYWORDS.has(nx.v))) {
            throw new PySyntaxError("Missing parentheses in call to 'print'. Did you mean print(...)?", line);
          }
          break;
        }
        default:
      }
    }

    const first = this.exprList(true);
    if (this.tok.k === "op") {
      const v = this.tok.v;
      if (v === "=") {
        const targets: Expr[] = [first];
        let value: Expr = first;
        while (this.eatOp("=")) {
          value = this.isKw("yield") ? this.yieldExpr() : this.exprList(true);
          targets.push(value);
        }
        targets.pop();
        for (const tg of targets) this.checkTarget(tg);
        return { t: "assign", targets, value, line };
      }
      if (AUG_OPS.has(v)) {
        this.p++;
        this.checkTarget(first, true);
        const value = this.isKw("yield") ? this.yieldExpr() : this.exprList();
        return { t: "aug", target: first, op: v.slice(0, -1), value, line };
      }
      if (v === ":" && (first.t === "name" || first.t === "attr" || first.t === "sub")) {
        this.p++;
        this.testExpr();
        const value = this.eatOp("=") ? this.exprList() : null;
        return { t: "ann", target: first, value, line };
      }
    }
    if (first.t === "name" && first.id === "print" && this.tok.k !== "nl" && this.tok.k !== "eof") this.err();
    return { t: "expr", e: first, line };
  }

  endOfSimple(): boolean {
    return this.tok.k === "nl" || this.tok.k === "eof" || this.isOp(";") || this.tok.k === "dedent";
  }

  checkTarget(e: Expr, simple = false): void {
    switch (e.t) {
      case "name":
        return;
      case "attr":
      case "sub":
        return;
      case "tuple":
      case "list":
        if (simple) break;
        e.items.forEach((x) => this.checkTarget(x));
        return;
      case "star":
        this.checkTarget(e.e);
        return;
      default:
    }
    const what =
      e.t === "call" ? "function call" : e.t === "num" || e.t === "str" || e.t === "fstr" ? "literal" : e.t === "bin" ? "expression" : e.t === "const" ? (e.v === null ? "None" : String(e.v)) : "expression";
    throw new PySyntaxError(`cannot assign to ${what} here. Maybe you meant '==' instead of '='?`, e.line);
  }

  yieldExpr(): Expr {
    const line = this.tok.line;
    this.expectKw("yield");
    const e = this.endOfSimple() || this.isOp(")") ? null : this.exprList();
    return { t: "yield", e, line };
  }

  targetAtom(): Expr {
    return this.postfix();
  }

  targetList(): Expr {
    const line = this.tok.line;
    const first = this.targetItem();
    if (!this.isOp(",")) return first;
    const items = [first];
    while (this.eatOp(",")) {
      if (this.isKw("in")) break;
      items.push(this.targetItem());
    }
    return { t: "tuple", items, line };
  }

  targetItem(): Expr {
    if (this.isOp("*")) {
      const line = this.tok.line;
      this.p++;
      return { t: "star", e: this.postfix(), line };
    }
    return this.bitOr();
  }

  exprList(allowStar = false): Expr {
    const line = this.tok.line;
    const first = this.starOrTest(allowStar);
    if (!this.isOp(",")) return first;
    const items = [first];
    while (this.eatOp(",")) {
      if (this.endOfSimple() || this.isOp("=") || this.isOp(")") || this.isOp(":")) break;
      items.push(this.starOrTest(true));
    }
    return { t: "tuple", items, line };
  }

  starOrTest(allow = true): Expr {
    if (allow && this.isOp("*")) {
      const line = this.tok.line;
      this.p++;
      return { t: "star", e: this.bitOr(), line };
    }
    return this.testExpr();
  }

  testExpr(): Expr {
    const t = this.tok;
    if (t.k === "name" && t.v === "lambda") return this.lambdaExpr();
    if (t.k === "name" && t.v === "yield") return this.yieldExpr();
    const e = this.orTest();
    if (this.isKw("if")) {
      this.p++;
      const c = this.orTest();
      if (!this.eatKw("else")) this.err("expected 'else' after 'if' expression");
      const b = this.testExpr();
      return { t: "ifx", c, a: e, b, line: t.line };
    }
    if (this.isOp(":=") && e.t === "name") {
      this.p++;
      return { t: "walrus", name: e.id, e: this.testExpr(), line: t.line };
    }
    return e;
  }

  lambdaExpr(): Expr {
    const line = this.tok.line;
    this.p++;
    const params = this.params(":");
    this.expectOp(":");
    return { t: "lambda", params, body: this.testExpr(), line };
  }

  orTest(): Expr {
    let l = this.andTest();
    while (this.isKw("or")) {
      const line = this.tok.line;
      this.p++;
      l = { t: "bool", op: "or", l, r: this.andTest(), line };
    }
    return l;
  }

  andTest(): Expr {
    let l = this.notTest();
    while (this.isKw("and")) {
      const line = this.tok.line;
      this.p++;
      l = { t: "bool", op: "and", l, r: this.notTest(), line };
    }
    return l;
  }

  notTest(): Expr {
    if (this.isKw("not")) {
      const line = this.tok.line;
      this.p++;
      return { t: "un", op: "not", e: this.notTest(), line };
    }
    return this.comparison();
  }

  comparison(): Expr {
    const first = this.bitOr();
    const ops: string[] = [];
    const rest: Expr[] = [];
    const line = this.tok.line;
    for (;;) {
      const t = this.tok;
      let op = "";
      if (t.k === "op" && ["==", "!=", "<", ">", "<=", ">="].includes(t.v)) {
        op = t.v;
        this.p++;
      } else if (t.k === "name" && t.v === "in") {
        op = "in";
        this.p++;
      } else if (t.k === "name" && t.v === "not" && this.peek().k === "name" && this.peek().v === "in") {
        op = "not in";
        this.p += 2;
      } else if (t.k === "name" && t.v === "is") {
        this.p++;
        op = this.eatKw("not") ? "is not" : "is";
      } else break;
      ops.push(op);
      rest.push(this.bitOr());
    }
    return ops.length ? { t: "cmp", first, ops, rest, line } : first;
  }

  binLevel(next: () => Expr, ops: string[]): Expr {
    let l = next();
    while (this.tok.k === "op" && ops.includes(this.tok.v)) {
      const op = this.tok.v;
      const line = this.tok.line;
      this.p++;
      l = { t: "bin", op, l, r: next(), line };
    }
    return l;
  }

  bitOr(): Expr {
    return this.binLevel(() => this.bitXor(), ["|"]);
  }
  bitXor(): Expr {
    return this.binLevel(() => this.bitAnd(), ["^"]);
  }
  bitAnd(): Expr {
    return this.binLevel(() => this.shift(), ["&"]);
  }
  shift(): Expr {
    return this.binLevel(() => this.arith(), ["<<", ">>"]);
  }
  arith(): Expr {
    return this.binLevel(() => this.term(), ["+", "-"]);
  }
  term(): Expr {
    return this.binLevel(() => this.factor(), ["*", "/", "//", "%", "@"]);
  }

  factor(): Expr {
    const t = this.tok;
    if (t.k === "op" && (t.v === "-" || t.v === "+" || t.v === "~")) {
      this.p++;
      return { t: "un", op: t.v, e: this.factor(), line: t.line };
    }
    return this.power();
  }

  power(): Expr {
    const base = this.postfix();
    if (this.isOp("**")) {
      const line = this.tok.line;
      this.p++;
      return { t: "bin", op: "**", l: base, r: this.factor(), line };
    }
    return base;
  }

  postfix(): Expr {
    let e = this.atom();
    for (;;) {
      const t = this.tok;
      if (t.k !== "op") break;
      if (t.v === "(") {
        this.p++;
        e = { t: "call", f: e, args: this.callArgs(), line: t.line };
      } else if (t.v === "[") {
        this.p++;
        const idx = this.subscript();
        this.expectOp("]");
        e = { t: "sub", o: e, idx, line: t.line };
      } else if (t.v === ".") {
        this.p++;
        const nt = this.tok;
        if (nt.k !== "name") this.err();
        this.p++;
        e = { t: "attr", o: e, name: nt.v, line: t.line };
      } else break;
    }
    return e;
  }

  callArgs(): Arg[] {
    const args: Arg[] = [];
    while (!this.isOp(")")) {
      if (this.eatOp("**")) args.push({ k: "dstar", e: this.testExpr() });
      else if (this.eatOp("*")) args.push({ k: "star", e: this.testExpr() });
      else if (this.tok.k === "name" && !KEYWORDS.has(this.tok.v) && this.peek().k === "op" && this.peek().v === "=") {
        const name = this.tok.v;
        this.p += 2;
        args.push({ k: "kw", name, e: this.testExpr() });
      } else {
        const e = this.testExpr();
        if (this.isKw("for")) {
          const gens = this.compGens();
          args.push({ k: "pos", e: { t: "comp", kind: "gen", elt: e, gens, line: e.line } });
        } else args.push({ k: "pos", e });
      }
      if (!this.eatOp(",")) break;
    }
    if (!this.isOp(")")) this.err("'(' was never closed");
    this.p++;
    return args;
  }

  subscript(): Expr {
    const line = this.tok.line;
    const one = (): Expr => {
      let lo: Expr | null = null;
      if (!this.isOp(":")) {
        lo = this.testExpr();
        if (!this.isOp(":")) return lo;
      }
      this.expectOp(":");
      let hi: Expr | null = null;
      let st: Expr | null = null;
      if (!this.isOp(":") && !this.isOp("]") && !this.isOp(",")) hi = this.testExpr();
      if (this.eatOp(":")) {
        if (!this.isOp("]") && !this.isOp(",")) st = this.testExpr();
      }
      return { t: "slice", lo, hi, st, line };
    };
    const first = one();
    if (!this.isOp(",")) return first;
    const items = [first];
    while (this.eatOp(",")) {
      if (this.isOp("]")) break;
      items.push(one());
    }
    return { t: "tuple", items, line };
  }

  compGens(): CompGen[] {
    const gens: CompGen[] = [];
    while (this.isKw("for")) {
      this.p++;
      const target = this.targetList();
      this.expectKw("in");
      const iter = this.orTest();
      const ifs: Expr[] = [];
      while (this.isKw("if")) {
        this.p++;
        ifs.push(this.orTestNoTernary());
      }
      gens.push({ target, iter, ifs });
    }
    return gens;
  }

  orTestNoTernary(): Expr {
    return this.orTest();
  }

  atom(): Expr {
    const t = this.tok;
    const line = t.line;
    switch (t.k) {
      case "num":
        this.p++;
        return { t: "num", v: t.n as bigint | number, line };
      case "str":
      case "fstr":
        return this.strings();
      case "name": {
        if (t.v === "True" || t.v === "False") {
          this.p++;
          return { t: "const", v: t.v === "True", line };
        }
        if (t.v === "None") {
          this.p++;
          return { t: "const", v: null, line };
        }
        if (KEYWORDS.has(t.v)) this.err();
        this.p++;
        return { t: "name", id: t.v, line };
      }
      case "op":
        break;
      default:
        this.err();
    }
    if (t.v === "(") {
      this.p++;
      if (this.eatOp(")")) return { t: "tuple", items: [], line };
      if (this.isKw("yield")) {
        const y = this.yieldExpr();
        this.expectOp(")");
        return y;
      }
      const first = this.starOrTest(true);
      if (this.isKw("for")) {
        const gens = this.compGens();
        this.expectOp(")");
        return { t: "comp", kind: "gen", elt: first, gens, line };
      }
      if (this.isOp(",")) {
        const items = [first];
        while (this.eatOp(",")) {
          if (this.isOp(")")) break;
          items.push(this.starOrTest(true));
        }
        this.expectOp(")", "'(' was never closed");
        return { t: "tuple", items, line };
      }
      if (!this.isOp(")")) this.err();
      this.p++;
      return first;
    }
    if (t.v === "[") {
      this.p++;
      if (this.eatOp("]")) return { t: "list", items: [], line };
      const first = this.starOrTest(true);
      if (this.isKw("for")) {
        const gens = this.compGens();
        this.expectOp("]");
        return { t: "comp", kind: "list", elt: first, gens, line };
      }
      const items = [first];
      while (this.eatOp(",")) {
        if (this.isOp("]")) break;
        items.push(this.starOrTest(true));
      }
      this.expectOp("]");
      return { t: "list", items, line };
    }
    if (t.v === "{") {
      this.p++;
      if (this.eatOp("}")) return { t: "dict", keys: [], vals: [], line };
      if (this.isOp("**")) {
        this.p++;
        const keys: (Expr | null)[] = [null];
        const vals: Expr[] = [this.bitOr()];
        return this.dictRest(keys, vals, line);
      }
      const first = this.starOrTest(true);
      if (this.eatOp(":")) {
        const v = this.testExpr();
        if (this.isKw("for")) {
          const gens = this.compGens();
          this.expectOp("}");
          return { t: "comp", kind: "dict", elt: first, val: v, gens, line };
        }
        return this.dictRest([first], [v], line);
      }
      if (this.isKw("for")) {
        const gens = this.compGens();
        this.expectOp("}");
        return { t: "comp", kind: "set", elt: first, gens, line };
      }
      const items = [first];
      while (this.eatOp(",")) {
        if (this.isOp("}")) break;
        items.push(this.starOrTest(true));
      }
      this.expectOp("}");
      return { t: "set", items, line };
    }
    if (t.v === "...") {
      this.p++;
      return { t: "name", id: "Ellipsis", line };
    }
    return this.err();
  }

  dictRest(keys: (Expr | null)[], vals: Expr[], line: number): Expr {
    while (this.eatOp(",")) {
      if (this.isOp("}")) break;
      if (this.eatOp("**")) {
        keys.push(null);
        vals.push(this.bitOr());
      } else {
        keys.push(this.testExpr());
        this.expectOp(":");
        vals.push(this.testExpr());
      }
    }
    this.expectOp("}");
    return { t: "dict", keys, vals, line };
  }

  strings(): Expr {
    const line = this.tok.line;
    let anyF = false;
    const parts: FPart[] = [];
    while (this.tok.k === "str" || this.tok.k === "fstr") {
      const t = this.tok;
      this.p++;
      if (t.k === "str") parts.push({ lit: t.v });
      else {
        anyF = true;
        parts.push(...parseFString(t.v, !!t.raw, t.line));
      }
    }
    if (!anyF) return { t: "str", v: parts.map((x) => x.lit ?? "").join(""), line };
    return { t: "fstr", parts, line };
  }
}

function parseExprText(src: string, line: number): Expr {
  const toks = tokenize("(" + src + ")").map((t) => ({ ...t, line }));
  const ps = new Parser(toks);
  const e = ps.exprList(true);
  if (ps.tok.k !== "nl" && ps.tok.k !== "eof") ps.err("f-string: invalid syntax");
  return e;
}

function parseFString(body: string, raw: boolean, line: number): FPart[] {
  const parts: FPart[] = [];
  let lit = "";
  const flush = () => {
    if (lit) {
      parts.push({ lit: raw ? lit : unescape(lit) });
      lit = "";
    }
  };
  let i = 0;
  while (i < body.length) {
    const c = body[i];
    if (c === "{") {
      if (body[i + 1] === "{") {
        lit += "{";
        i += 2;
        continue;
      }
      flush();
      // find matching close brace at depth 0
      let depth = 0;
      let j = i + 1;
      let quote = "";
      let exprEnd = -1;
      let convAt = -1;
      let specAt = -1;
      for (; j < body.length; j++) {
        const ch = body[j];
        if (quote) {
          if (ch === quote) quote = "";
          continue;
        }
        if (ch === "'" || ch === '"') quote = ch;
        else if (ch === "(" || ch === "[" || ch === "{") depth++;
        else if (ch === ")" || ch === "]") depth--;
        else if (ch === "}") {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && ch === "!" && body[j + 1] !== "=" && exprEnd < 0) {
          exprEnd = j;
          convAt = j + 1;
        } else if (depth === 0 && ch === ":" && specAt < 0) {
          if (exprEnd < 0) exprEnd = j;
          specAt = j + 1;
          // spec may contain nested {..}: scan to matching close
          let d2 = 0;
          let k = j + 1;
          for (; k < body.length; k++) {
            if (body[k] === "{") d2++;
            else if (body[k] === "}") {
              if (d2 === 0) break;
              d2--;
            }
          }
          j = k - 1;
        }
      }
      if (j >= body.length) throw new PySyntaxError("f-string: expecting '}'", line);
      const exprSrc = body.slice(i + 1, exprEnd >= 0 ? exprEnd : j);
      let conv: string | undefined;
      if (convAt >= 0) conv = body.slice(convAt, specAt >= 0 ? specAt - 1 : j).trim();
      const spec = specAt >= 0 ? parseFString(body.slice(specAt, j), raw, line) : undefined;
      let src = exprSrc;
      let label: string | undefined;
      const eq = /=\s*$/.exec(src);
      if (eq && !/[=!<>]=\s*$/.test(src)) {
        label = src;
        src = src.slice(0, eq.index);
      }
      if (!src.trim()) throw new PySyntaxError("f-string: empty expression not allowed", line);
      parts.push({ e: parseExprText(src, line), conv, spec, label });
      i = j + 1;
      continue;
    }
    if (c === "}") {
      if (body[i + 1] === "}") {
        lit += "}";
        i += 2;
        continue;
      }
      throw new PySyntaxError("f-string: single '}' is not allowed", line);
    }
    lit += c;
    i++;
  }
  flush();
  return parts;
}

export function parsePython(src: string): Stmt[] {
  return new Parser(tokenize(src)).parseModule();
}
