import { parsePython, PySyntaxError, type Expr, type FPart, type Param, type Stmt } from "./pyParser";

export type PyVal =
  | null
  | boolean
  | bigint
  | number
  | string
  | PyList
  | PyTuple
  | PyDict
  | PySet
  | PyRange
  | PyFunc
  | PyBuiltin
  | PyModule
  | PyClass
  | PyInstance
  | PyExceptionObj
  | PyGen
  | PyBoundMethod;

export interface PyList {
  __t: "list";
  v: PyVal[];
}
export interface PyTuple {
  __t: "tuple";
  v: PyVal[];
}
export interface PyDict {
  __t: "dict";
  m: Map<string, { k: PyVal; v: PyVal }>;
}
export interface PySet {
  __t: "set";
  m: Map<string, PyVal>;
}
export interface PyRange {
  __t: "range";
  start: number;
  stop: number;
  step: number;
}
export interface PyFunc {
  __t: "func";
  name: string;
  params: Param[];
  defs: (PyVal | undefined)[];
  body: Stmt[];
  closure: Env;
  globals: Set<string>;
  nonlocals: Set<string>;
  isGen: boolean;
}
export interface PyBuiltin {
  __t: "builtin";
  name: string;
  fn: (args: PyVal[], kw: Record<string, PyVal>, line: number) => PyVal;
}
export interface PyModule {
  __t: "module";
  name: string;
  attrs: Record<string, PyVal>;
}
export interface PyClass {
  __t: "class";
  name: string;
  bases: PyClass[];
  attrs: Record<string, PyVal>;
}
export interface PyInstance {
  __t: "inst";
  cls: PyClass;
  attrs: Record<string, PyVal>;
}
export interface PyExceptionObj {
  __t: "exc";
  type: string;
  msg: string;
  line: number;
}
export interface PyGen {
  __t: "gen";
  items: PyVal[];
  idx: number;
}
export interface PyBoundMethod {
  __t: "bound";
  self: PyVal;
  fn: PyFunc | PyBuiltin;
}

export interface TurtleStroke {
  kind: "line" | "dot" | "text";
  x1: number;
  y1: number;
  x2?: number;
  y2?: number;
  color: string;
  width: number;
  text?: string;
  align?: string;
  font?: string;
  size?: number;
}

export interface TurtleState {
  x: number;
  y: number;
  heading: number; // degrees, 0 = east, 90 = north (standard Python turtle)
  penDown: boolean;
  color: string;
  fillColor: string;
  width: number;
  visible: boolean;
  bgcolor: string;
  speed: number;
}

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  error: string | null;
  turtleStrokes: TurtleStroke[];
  turtleState: TurtleState;
  durationMs: number;
  engine: "browser" | "pyodide";
  hasTimer: boolean;
  stepTimer?: () => { strokes: TurtleStroke[]; state: TurtleState; delayMs: number } | null;
}

export interface PythonRunOptions {
  maxSteps?: number;
  echoPrompt?: boolean;
  runTimersOnce?: number;
}

class PyRuntimeSignal {
  kind: "return" | "break" | "continue" | "raise" | "stop";
  val?: PyVal;
  exc?: PyExceptionObj;
  constructor(kind: PyRuntimeSignal["kind"], val?: PyVal, exc?: PyExceptionObj) {
    this.kind = kind;
    this.val = val;
    this.exc = exc;
  }
}

class Env {
  vars = new Map<string, PyVal>();
  parent: Env | null;
  globalsRef: Env;
  declaredGlobals = new Set<string>();
  declaredNonlocals = new Set<string>();

  constructor(parent: Env | null = null, globalsRef?: Env) {
    this.parent = parent;
    this.globalsRef = globalsRef ?? this;
  }

  get(name: string): PyVal | undefined {
    if (this.declaredGlobals.has(name)) return this.globalsRef.vars.get(name);
    if (this.vars.has(name)) return this.vars.get(name);
    let p = this.parent;
    while (p) {
      if (p.vars.has(name)) return p.vars.get(name);
      p = p.parent;
    }
    return undefined;
  }

  set(name: string, val: PyVal): void {
    if (this.declaredGlobals.has(name)) {
      this.globalsRef.vars.set(name, val);
      return;
    }
    if (this.declaredNonlocals.has(name)) {
      let p = this.parent;
      while (p && p !== this.globalsRef) {
        if (p.vars.has(name)) {
          p.vars.set(name, val);
          return;
        }
        p = p.parent;
      }
    }
    this.vars.set(name, val);
  }

  del(name: string): boolean {
    if (this.declaredGlobals.has(name)) return this.globalsRef.vars.delete(name);
    return this.vars.delete(name);
  }
}

function isObj(v: PyVal): v is Exclude<PyVal, null | boolean | bigint | number | string> {
  return typeof v === "object" && v !== null;
}

function isInt(v: PyVal): v is bigint {
  return typeof v === "bigint";
}

function isNum(v: PyVal): v is bigint | number | boolean {
  return typeof v === "bigint" || typeof v === "number" || typeof v === "boolean";
}

function toNum(v: PyVal, line = 0): number {
  if (typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "boolean") return v ? 1 : 0;
  throw exc("TypeError", `must be real number, not ${pyTypeName(v)}`, line);
}

function toIntExact(v: PyVal, line = 0): number {
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "boolean") return v ? 1 : 0;
  throw exc("TypeError", `'${pyTypeName(v)}' object cannot be interpreted as an integer`, line);
}

function exc(type: string, msg: string, line = 0): PyRuntimeSignal {
  return new PyRuntimeSignal("raise", undefined, { __t: "exc", type, msg, line });
}

function pyTypeName(v: PyVal): string {
  if (v === null) return "NoneType";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "bigint") return "int";
  if (typeof v === "number") return "float";
  if (typeof v === "string") return "str";
  switch (v.__t) {
    case "list": return "list";
    case "tuple": return "tuple";
    case "dict": return "dict";
    case "set": return "set";
    case "range": return "range";
    case "func":
    case "builtin":
    case "bound": return "function";
    case "module": return "module";
    case "class": return "type";
    case "inst": return v.cls.name;
    case "exc": return v.type;
    case "gen": return "generator";
  }
}

function pyBool(v: PyVal): boolean {
  if (v === null || v === false) return false;
  if (v === true) return true;
  if (typeof v === "bigint") return v !== 0n;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") return v.length > 0;
  if (v.__t === "list" || v.__t === "tuple") return v.v.length > 0;
  if (v.__t === "dict" || v.__t === "set") return v.m.size > 0;
  if (v.__t === "range") return rangeLen(v) > 0;
  return true;
}

function rangeLen(r: PyRange): number {
  if (r.step > 0 && r.start < r.stop) return Math.floor((r.stop - r.start - 1) / r.step) + 1;
  if (r.step < 0 && r.start > r.stop) return Math.floor((r.start - r.stop - 1) / -r.step) + 1;
  return 0;
}

function pyFloatStr(n: number): string {
  if (Number.isNaN(n)) return "nan";
  if (n === Infinity) return "inf";
  if (n === -Infinity) return "-inf";
  if (Object.is(n, -0)) return "-0.0";
  const s = String(n);
  if (s.includes(".") || s.includes("e") || s.includes("E")) return s;
  return s + ".0";
}

export function pyRepr(v: PyVal, seen = new Set<object>()): string {
  if (v === null) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "number") return pyFloatStr(v);
  if (typeof v === "string") {
    const hasSingle = v.includes("'");
    const hasDouble = v.includes('"');
    const q = hasSingle && !hasDouble ? '"' : "'";
    let body = v
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\t/g, "\\t");
    if (q === "'") body = body.replace(/'/g, "\\'");
    else body = body.replace(/"/g, '\\"');
    return `${q}${body}${q}`;
  }
  if (seen.has(v)) return v.__t === "list" ? "[...]" : v.__t === "dict" ? "{...}" : "(...)";
  seen.add(v);
  let out = "";
  switch (v.__t) {
    case "list":
      out = "[" + v.v.map((x) => pyRepr(x, seen)).join(", ") + "]";
      break;
    case "tuple":
      out = v.v.length === 1 ? `(${pyRepr(v.v[0], seen)},)` : `(${v.v.map((x) => pyRepr(x, seen)).join(", ")})`;
      break;
    case "dict":
      out = "{" + Array.from(v.m.values()).map((e) => `${pyRepr(e.k, seen)}: ${pyRepr(e.v, seen)}`).join(", ") + "}";
      break;
    case "set":
      out = v.m.size === 0 ? "set()" : "{" + Array.from(v.m.values()).map((x) => pyRepr(x, seen)).join(", ") + "}";
      break;
    case "range":
      out = v.step === 1 ? `range(${v.start}, ${v.stop})` : `range(${v.start}, ${v.stop}, ${v.step})`;
      break;
    case "func":
      out = `<function ${v.name}>`;
      break;
    case "builtin":
      out = `<built-in function ${v.name}>`;
      break;
    case "bound":
      out = `<bound method ${v.fn.name}>`;
      break;
    case "module":
      out = `<module '${v.name}'>`;
      break;
    case "class":
      out = `<class '${v.name}'>`;
      break;
    case "inst":
      out = `<${v.cls.name} object>`;
      break;
    case "exc":
      out = `${v.type}('${v.msg}')`;
      break;
    case "gen":
      out = `<generator object>`;
      break;
  }
  seen.delete(v);
  return out;
}

export function pyStr(v: PyVal): string {
  if (typeof v === "string") return v;
  return pyRepr(v);
}

function hashKey(v: PyVal, line = 0): string {
  if (v === null) return "N";
  if (typeof v === "boolean") return v ? "I:1" : "I:0";
  if (typeof v === "bigint") return "I:" + v.toString();
  if (typeof v === "number") return Number.isInteger(v) ? "I:" + String(v) : "F:" + String(v);
  if (typeof v === "string") return "S:" + v;
  if (isObj(v) && v.__t === "tuple") return "T:(" + v.v.map((x) => hashKey(x, line)).join(",") + ")";
  throw exc("TypeError", `unhashable type: '${pyTypeName(v)}'`, line);
}

function pyEqual(a: PyVal, b: PyVal): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (isNum(a) && isNum(b)) {
    if (typeof a === "number" || typeof b === "number") return toNum(a) === toNum(b);
    const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
    const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
    return ba === bb;
  }
  if (typeof a !== typeof b) return false;
  if (!isObj(a) || !isObj(b)) return false;
  if (a.__t !== b.__t) return false;
  if (a.__t === "list" && b.__t === "list") {
    return a.v.length === b.v.length && a.v.every((x, i) => pyEqual(x, b.v[i]));
  }
  if (a.__t === "tuple" && b.__t === "tuple") {
    return a.v.length === b.v.length && a.v.every((x, i) => pyEqual(x, b.v[i]));
  }
  if (a.__t === "set" && b.__t === "set") {
    if (a.m.size !== b.m.size) return false;
    for (const k of a.m.keys()) if (!b.m.has(k)) return false;
    return true;
  }
  if (a.__t === "dict" && b.__t === "dict") {
    if (a.m.size !== b.m.size) return false;
    for (const [k, ent] of a.m.entries()) {
      const o = b.m.get(k);
      if (!o || !pyEqual(ent.v, o.v)) return false;
    }
    return true;
  }
  return false;
}

function pyCmp(a: PyVal, b: PyVal, line: number): number {
  if (isNum(a) && isNum(b)) {
    if (typeof a === "number" || typeof b === "number") {
      const na = toNum(a), nb = toNum(b);
      if (Number.isNaN(na) || Number.isNaN(nb)) return NaN;
      return na < nb ? -1 : na > nb ? 1 : 0;
    }
    const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
    const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
    return ba < bb ? -1 : ba > bb ? 1 : 0;
  }
  if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
  if (isObj(a) && isObj(b) && a.__t === b.__t && (a.__t === "list" || a.__t === "tuple")) {
    const bv = (b as PyList | PyTuple).v;
    const len = Math.min(a.v.length, bv.length);
    for (let i = 0; i < len; i++) {
      if (!pyEqual(a.v[i], bv[i])) return pyCmp(a.v[i], bv[i], line);
    }
    return a.v.length - bv.length;
  }
  throw exc("TypeError", `'<' not supported between instances of '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
}

function pyIn(item: PyVal, container: PyVal, line: number): boolean {
  if (typeof container === "string") {
    if (typeof item !== "string") throw exc("TypeError", `'in <string>' requires string as left operand, not ${pyTypeName(item)}`, line);
    return container.includes(item);
  }
  if (isObj(container)) {
    if (container.__t === "list" || container.__t === "tuple") return container.v.some((x) => pyEqual(x, item));
    if (container.__t === "dict") {
      try { return container.m.has(hashKey(item, line)); } catch { return false; }
    }
    if (container.__t === "set") {
      try { return container.m.has(hashKey(item, line)); } catch { return false; }
    }
    if (container.__t === "range") {
      if (!isNum(item)) return false;
      const n = toNum(item);
      if (!Number.isInteger(n)) return false;
      const { start, stop, step } = container;
      if (step > 0) return n >= start && n < stop && (n - start) % step === 0;
      return n <= start && n > stop && (start - n) % -step === 0;
    }
  }
  throw exc("TypeError", `argument of type '${pyTypeName(container)}' is not iterable`, line);
}

function toArray(v: PyVal, line: number): PyVal[] {
  if (typeof v === "string") return Array.from(v);
  if (isObj(v)) {
    if (v.__t === "list" || v.__t === "tuple") return [...v.v];
    if (v.__t === "dict") return Array.from(v.m.values()).map((e) => e.k);
    if (v.__t === "set") return Array.from(v.m.values());
    if (v.__t === "range") {
      const arr: PyVal[] = [];
      const n = rangeLen(v);
      for (let i = 0; i < n; i++) arr.push(BigInt(v.start + i * v.step));
      return arr;
    }
    if (v.__t === "gen") {
      const rest = v.items.slice(v.idx);
      v.idx = v.items.length;
      return rest;
    }
  }
  throw exc("TypeError", `'${pyTypeName(v)}' object is not iterable`, line);
}

function formatPyVal(val: PyVal, spec: string, line: number): string {
  if (!spec) return pyStr(val);
  // [[fill]align][sign][#][0][width][grouping_option][.precision][type]
  const m = /^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?([_,])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
  if (!m) return pyStr(val);
  let [, fill = " ", align, sign = "", alt, zero, widthStr, grp, precStr, type] = m;
  if (zero && !align) {
    fill = "0";
    align = "=";
  }
  const width = widthStr ? parseInt(widthStr, 10) : 0;
  const prec = precStr !== undefined ? parseInt(precStr, 10) : undefined;
  let body = "";
  let prefix = "";
  const numeric = isNum(val) && type !== "s";

  if (numeric) {
    if (!align) align = ">";
    const num = toNum(val, line);
    const neg = num < 0 || Object.is(num, -0);
    const abs = Math.abs(num);
    if (neg) prefix = "-";
    else if (sign === "+" || sign === " ") prefix = sign;

    const effType = type ?? (typeof val === "bigint" && prec === undefined ? "d" : "f_auto");
    if (effType === "d" || effType === "b" || effType === "o" || effType === "x" || effType === "X") {
      const bi = typeof val === "bigint" ? (val < 0n ? -val : val) : BigInt(Math.trunc(abs));
      const radix = effType === "b" ? 2 : effType === "o" ? 8 : effType === "x" || effType === "X" ? 16 : 10;
      let digits = bi.toString(radix);
      if (effType === "X") digits = digits.toUpperCase();
      if (alt) {
        if (effType === "b") prefix += "0b";
        else if (effType === "o") prefix += "0o";
        else if (effType === "x") prefix += "0x";
        else if (effType === "X") prefix += "0X";
      }
      if (grp === ",") digits = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      else if (grp === "_") digits = digits.replace(/\B(?=(\d{4})+(?!\d))/g, "_");
      body = digits;
    } else if (effType === "%") {
      const p = prec ?? 6;
      body = (abs * 100).toFixed(p) + "%";
    } else if (effType === "f" || effType === "F") {
      const p = prec ?? 6;
      body = abs.toFixed(p);
      if (grp) {
        const [ip, fp] = body.split(".");
        const sep = grp;
        body = ip.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (fp !== undefined ? "." + fp : "");
      }
    } else if (effType === "e" || effType === "E") {
      body = abs.toExponential(prec ?? 6);
      if (effType === "E") body = body.toUpperCase();
    } else if (effType === "g" || effType === "G") {
      body = Number(abs.toPrecision(prec ?? 6)).toString();
      if (effType === "G") body = body.toUpperCase();
    } else {
      body = pyFloatStr(abs);
    }
  } else {
    if (!align) align = "<";
    body = pyStr(val);
    if (prec !== undefined) body = body.slice(0, prec);
  }

  const totalLen = prefix.length + body.length;
  const pad = Math.max(0, width - totalLen);
  if (pad === 0) return prefix + body;
  if (align === "<") return prefix + body + fill.repeat(pad);
  if (align === ">") return fill.repeat(pad) + prefix + body;
  if (align === "=") return prefix + fill.repeat(pad) + body;
  const left = Math.floor(pad / 2);
  return fill.repeat(left) + prefix + body + fill.repeat(pad - left);
}

function sliceBounds(lo: number | null, hi: number | null, st: number | null, len: number, line: number): [number, number, number] {
  const step = st ?? 1;
  if (step === 0) throw exc("ValueError", "slice step cannot be zero", line);
  const clamp = (v: number, def: number) => {
    let x = v;
    if (x < 0) x += len;
    if (x < 0) x = step < 0 ? -1 : 0;
    if (x >= len) x = step < 0 ? len - 1 : len;
    return x ?? def;
  };
  const start = lo === null ? (step > 0 ? 0 : len - 1) : clamp(lo, 0);
  const stop = hi === null ? (step > 0 ? len : -1) : clamp(hi, len);
  return [start, stop, step];
}

function biPow(base: bigint, exp: bigint, line: number): bigint | number {
  if (exp < 0n) return Math.pow(Number(base), Number(exp));
  if (exp > 100000n) throw exc("OverflowError", "exponent too large", line);
  let res = 1n;
  let b = base;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) res *= b;
    b *= b;
    e >>= 1n;
  }
  return res;
}

export function runPythonBrowser(code: string, stdin = "", options: PythonRunOptions = {}): PythonRunResult {
  const t0 = performance.now();
  const maxSteps = options.maxSteps ?? 120000;
  const echoPrompt = options.echoPrompt ?? false;
  const stdinLines = stdin.replace(/\r\n?/g, "\n").split("\n");
  if (stdinLines.length && stdinLines[stdinLines.length - 1] === "") stdinLines.pop();
  let stdinIdx = 0;

  let out = "";
  let steps = 0;
  const strokes: TurtleStroke[] = [];
  const tState: TurtleState = {
    x: 0,
    y: 0,
    heading: 0,
    penDown: true,
    color: "#38bdf8",
    fillColor: "#38bdf8",
    width: 2,
    visible: true,
    bgcolor: "#090d16",
    speed: 6,
  };
  let timerCallback: PyVal | null = null;
  let timerDelay = 40;

  let ast: Stmt[];
  try {
    ast = parsePython(code);
  } catch (err) {
    const durationMs = Math.round((performance.now() - t0) * 100) / 100;
    if (err instanceof PySyntaxError) {
      const msg = `${err.kind}: ${err.message} (line ${err.line})`;
      return { stdout: "", stderr: msg, error: msg, turtleStrokes: strokes, turtleState: tState, durationMs, engine: "browser", hasTimer: false };
    }
    const msg = String(err);
    return { stdout: "", stderr: msg, error: msg, turtleStrokes: strokes, turtleState: tState, durationMs, engine: "browser", hasTimer: false };
  }

  const globalEnv = new Env();

  const tick = (line: number) => {
    steps++;
    if (steps > maxSteps) throw exc("RuntimeError", "Vượt quá giới hạn số bước thực thi (kiểm tra vòng lặp vô hạn)", line);
  };

  function makeBuiltin(name: string, fn: PyBuiltin["fn"]): PyBuiltin {
    return { __t: "builtin", name, fn };
  }

  function callPy(fnVal: PyVal, args: PyVal[], kw: Record<string, PyVal>, line: number): PyVal {
    tick(line);
    if (!isObj(fnVal)) throw exc("TypeError", `'${pyTypeName(fnVal)}' object is not callable`, line);
    if (fnVal.__t === "builtin") return fnVal.fn(args, kw, line);
    if (fnVal.__t === "bound") return callPy(fnVal.fn, [fnVal.self, ...args], kw, line);
    if (fnVal.__t === "class") {
      const inst: PyInstance = { __t: "inst", cls: fnVal, attrs: {} };
      const init = lookupClassAttr(fnVal, "__init__");
      if (init) callPy(init, [inst, ...args], kw, line);
      return inst;
    }
    if (fnVal.__t === "func") {
      const localEnv = new Env(fnVal.closure, globalEnv);
      for (const g of fnVal.globals) localEnv.declaredGlobals.add(g);
      for (const nl of fnVal.nonlocals) localEnv.declaredNonlocals.add(nl);

      const kwRest = { ...kw };
      let posIdx = 0;
      const varargItems: PyVal[] = [];

      for (let i = 0; i < fnVal.params.length; i++) {
        const prm = fnVal.params[i];
        if (prm.kind === "pos") {
          if (posIdx < args.length) {
            if (prm.name in kwRest) throw exc("TypeError", `${fnVal.name}() got multiple values for argument '${prm.name}'`, line);
            localEnv.vars.set(prm.name, args[posIdx++]);
          } else if (prm.name in kwRest) {
            localEnv.vars.set(prm.name, kwRest[prm.name]);
            delete kwRest[prm.name];
          } else if (fnVal.defs[i] !== undefined) {
            localEnv.vars.set(prm.name, fnVal.defs[i]!);
          } else {
            throw exc("TypeError", `${fnVal.name}() missing required positional argument: '${prm.name}'`, line);
          }
        } else if (prm.kind === "vararg") {
          while (posIdx < args.length) varargItems.push(args[posIdx++]);
          localEnv.vars.set(prm.name, { __t: "tuple", v: varargItems });
        } else if (prm.kind === "kwonly") {
          if (prm.name in kwRest) {
            localEnv.vars.set(prm.name, kwRest[prm.name]);
            delete kwRest[prm.name];
          } else if (fnVal.defs[i] !== undefined) {
            localEnv.vars.set(prm.name, fnVal.defs[i]!);
          } else {
            throw exc("TypeError", `${fnVal.name}() missing required keyword-only argument: '${prm.name}'`, line);
          }
        } else if (prm.kind === "kwarg") {
          const d: PyDict = { __t: "dict", m: new Map() };
          for (const [k, v] of Object.entries(kwRest)) {
            d.m.set("S:" + k, { k, v });
            delete kwRest[k];
          }
          localEnv.vars.set(prm.name, d);
        }
      }
      if (posIdx < args.length) throw exc("TypeError", `${fnVal.name}() takes fewer positional arguments`, line);
      const extraKw = Object.keys(kwRest);
      if (extraKw.length) throw exc("TypeError", `${fnVal.name}() got an unexpected keyword argument '${extraKw[0]}'`, line);

      if (fnVal.isGen) {
        const items: PyVal[] = [];
        try {
          execBlock(fnVal.body, localEnv, items);
        } catch (sig) {
          if (sig instanceof PyRuntimeSignal && sig.kind === "return") {
            // normal generator stop
          } else throw sig;
        }
        return { __t: "gen", items, idx: 0 };
      }

      try {
        execBlock(fnVal.body, localEnv);
      } catch (sig) {
        if (sig instanceof PyRuntimeSignal && sig.kind === "return") return sig.val ?? null;
        throw sig;
      }
      return null;
    }
    throw exc("TypeError", `'${pyTypeName(fnVal)}' object is not callable`, line);
  }

  function lookupClassAttr(cls: PyClass, name: string): PyVal | undefined {
    if (name in cls.attrs) return cls.attrs[name];
    for (const b of cls.bases) {
      const v = lookupClassAttr(b, name);
      if (v !== undefined) return v;
    }
    return undefined;
  }

  function evalBin(op: string, a: PyVal, b: PyVal, line: number): PyVal {
    if (op === "+") {
      if (typeof a === "string" && typeof b === "string") return a + b;
      if (isObj(a) && isObj(b) && a.__t === "list" && b.__t === "list") return { __t: "list", v: [...a.v, ...b.v] };
      if (isObj(a) && isObj(b) && a.__t === "tuple" && b.__t === "tuple") return { __t: "tuple", v: [...a.v, ...b.v] };
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") return toNum(a) + toNum(b);
        return (typeof a === "boolean" ? (a ? 1n : 0n) : a) + (typeof b === "boolean" ? (b ? 1n : 0n) : b);
      }
    }
    if (op === "-") {
      if (isObj(a) && isObj(b) && a.__t === "set" && b.__t === "set") {
        const m = new Map<string, PyVal>();
        for (const [k, v] of a.m) if (!b.m.has(k)) m.set(k, v);
        return { __t: "set", m };
      }
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") return toNum(a) - toNum(b);
        return (typeof a === "boolean" ? (a ? 1n : 0n) : a) - (typeof b === "boolean" ? (b ? 1n : 0n) : b);
      }
    }
    if (op === "*") {
      if (typeof a === "string" && isNum(b)) return a.repeat(Math.max(0, toIntExact(b, line)));
      if (isNum(a) && typeof b === "string") return b.repeat(Math.max(0, toIntExact(a, line)));
      if (isObj(a) && a.__t === "list" && isNum(b)) {
        const n = Math.max(0, toIntExact(b, line));
        const v: PyVal[] = [];
        for (let i = 0; i < n; i++) v.push(...a.v);
        return { __t: "list", v };
      }
      if (isNum(a) && isObj(b) && b.__t === "list") {
        const n = Math.max(0, toIntExact(a, line));
        const v: PyVal[] = [];
        for (let i = 0; i < n; i++) v.push(...b.v);
        return { __t: "list", v };
      }
      if (isObj(a) && a.__t === "tuple" && isNum(b)) {
        const n = Math.max(0, toIntExact(b, line));
        const v: PyVal[] = [];
        for (let i = 0; i < n; i++) v.push(...a.v);
        return { __t: "tuple", v };
      }
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") return toNum(a) * toNum(b);
        return (typeof a === "boolean" ? (a ? 1n : 0n) : a) * (typeof b === "boolean" ? (b ? 1n : 0n) : b);
      }
    }
    if (op === "/") {
      if (isNum(a) && isNum(b)) {
        const nb = toNum(b);
        if (nb === 0) throw exc("ZeroDivisionError", "division by zero", line);
        return toNum(a) / nb;
      }
    }
    if (op === "//") {
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") {
          const nb = toNum(b);
          if (nb === 0) throw exc("ZeroDivisionError", "floor division by zero", line);
          return Math.floor(toNum(a) / nb);
        }
        const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
        const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
        if (bb === 0n) throw exc("ZeroDivisionError", "integer division or modulo by zero", line);
        let q = ba / bb;
        const r = ba % bb;
        if (r !== 0n && (r < 0n) !== (bb < 0n)) q -= 1n;
        return q;
      }
    }
    if (op === "%") {
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") {
          const na = toNum(a), nb = toNum(b);
          if (nb === 0) throw exc("ZeroDivisionError", "modulo by zero", line);
          return ((na % nb) + nb) % nb;
        }
        const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
        const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
        if (bb === 0n) throw exc("ZeroDivisionError", "integer modulo by zero", line);
        return ((ba % bb) + bb) % bb;
      }
    }
    if (op === "**") {
      if (isNum(a) && isNum(b)) {
        if (typeof a === "number" || typeof b === "number") return Math.pow(toNum(a), toNum(b));
        const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
        const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
        return biPow(ba, bb, line);
      }
    }
    if (["&", "|", "^", "<<", ">>"].includes(op)) {
      if (op === "|" && isObj(a) && isObj(b) && a.__t === "set" && b.__t === "set") {
        const m = new Map(a.m);
        for (const [k, v] of b.m) m.set(k, v);
        return { __t: "set", m };
      }
      if (op === "&" && isObj(a) && isObj(b) && a.__t === "set" && b.__t === "set") {
        const m = new Map<string, PyVal>();
        for (const [k, v] of a.m) if (b.m.has(k)) m.set(k, v);
        return { __t: "set", m };
      }
      if (isInt(a) || typeof a === "boolean") {
        if (isInt(b) || typeof b === "boolean") {
          const ba = typeof a === "boolean" ? (a ? 1n : 0n) : a;
          const bb = typeof b === "boolean" ? (b ? 1n : 0n) : b;
          if (op === "&") return ba & bb;
          if (op === "|") return ba | bb;
          if (op === "^") return ba ^ bb;
          if (op === "<<") {
            if (bb < 0n) throw exc("ValueError", "negative shift count", line);
            return ba << bb;
          }
          if (op === ">>") {
            if (bb < 0n) throw exc("ValueError", "negative shift count", line);
            return ba >> bb;
          }
        }
      }
    }
    throw exc("TypeError", `unsupported operand type(s) for ${op}: '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
  }

  function getMethod(obj: PyVal, name: string, line: number): PyVal {
    if (typeof obj === "string") {
      switch (name) {
        case "upper": return makeBuiltin("upper", () => obj.toUpperCase());
        case "lower": return makeBuiltin("lower", () => obj.toLowerCase());
        case "capitalize": return makeBuiltin("capitalize", () => obj.length ? obj[0].toUpperCase() + obj.slice(1).toLowerCase() : "");
        case "title": return makeBuiltin("title", () => obj.replace(/\b\w/g, (c) => c.toUpperCase()));
        case "swapcase": return makeBuiltin("swapcase", () => Array.from(obj).map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(""));
        case "strip": return makeBuiltin("strip", (args) => {
          if (!args.length) return obj.trim();
          const ch = String(args[0]);
          const esc = ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return obj.replace(new RegExp(`^[${esc}]+|[${esc}]+$`, "g"), "");
        });
        case "lstrip": return makeBuiltin("lstrip", () => obj.trimStart());
        case "rstrip": return makeBuiltin("rstrip", () => obj.trimEnd());
        case "split": return makeBuiltin("split", (args) => {
          if (!args.length || args[0] === null) {
            const parts = obj.trim().length === 0 ? [] : obj.trim().split(/\s+/);
            return { __t: "list", v: parts };
          }
          const sep = String(args[0]);
          const maxsplit = args[1] !== undefined ? toIntExact(args[1], line) : -1;
          if (maxsplit < 0) return { __t: "list", v: obj.split(sep) };
          const res: string[] = [];
          let cur = obj;
          for (let i = 0; i < maxsplit; i++) {
            const idx = cur.indexOf(sep);
            if (idx < 0) break;
            res.push(cur.slice(0, idx));
            cur = cur.slice(idx + sep.length);
          }
          res.push(cur);
          return { __t: "list", v: res };
        });
        case "join": return makeBuiltin("join", (args) => {
          const items = toArray(args[0], line);
          return items.map((x) => {
            if (typeof x !== "string") throw exc("TypeError", `sequence item: expected str instance, ${pyTypeName(x)} found`, line);
            return x;
          }).join(obj);
        });
        case "replace": return makeBuiltin("replace", (args) => {
          const oldS = String(args[0] ?? "");
          const newS = String(args[1] ?? "");
          if (args[2] !== undefined) {
            let count = toIntExact(args[2], line);
            let res = obj;
            while (count-- > 0 && res.includes(oldS)) res = res.replace(oldS, newS);
            return res;
          }
          return obj.split(oldS).join(newS);
        });
        case "find": return makeBuiltin("find", (args) => {
          const sub = String(args[0] ?? "");
          const start = args[1] !== undefined ? toIntExact(args[1], line) : 0;
          return BigInt(obj.indexOf(sub, start));
        });
        case "rfind": return makeBuiltin("rfind", (args) => BigInt(obj.lastIndexOf(String(args[0] ?? ""))));
        case "index": return makeBuiltin("index", (args) => {
          const idx = obj.indexOf(String(args[0] ?? ""));
          if (idx < 0) throw exc("ValueError", "substring not found", line);
          return BigInt(idx);
        });
        case "count": return makeBuiltin("count", (args) => {
          const sub = String(args[0] ?? "");
          if (!sub) return BigInt(obj.length + 1);
          let c = 0, pos = 0;
          while ((pos = obj.indexOf(sub, pos)) >= 0) { c++; pos += sub.length; }
          return BigInt(c);
        });
        case "startswith": return makeBuiltin("startswith", (args) => obj.startsWith(String(args[0] ?? "")));
        case "endswith": return makeBuiltin("endswith", (args) => obj.endsWith(String(args[0] ?? "")));
        case "isdigit": return makeBuiltin("isdigit", () => obj.length > 0 && /^\d+$/.test(obj));
        case "isalpha": return makeBuiltin("isalpha", () => obj.length > 0 && /^[\p{L}]+$/u.test(obj));
        case "isalnum": return makeBuiltin("isalnum", () => obj.length > 0 && /^[\p{L}\d]+$/u.test(obj));
        case "isspace": return makeBuiltin("isspace", () => obj.length > 0 && /^\s+$/.test(obj));
        case "islower": return makeBuiltin("islower", () => obj.length > 0 && obj === obj.toLowerCase() && obj !== obj.toUpperCase());
        case "isupper": return makeBuiltin("isupper", () => obj.length > 0 && obj === obj.toUpperCase() && obj !== obj.toLowerCase());
        case "zfill": return makeBuiltin("zfill", (args) => obj.padStart(toIntExact(args[0], line), "0"));
        case "center": return makeBuiltin("center", (args) => {
          const w = toIntExact(args[0], line);
          const ch = args[1] !== undefined ? String(args[1]) : " ";
          const pad = Math.max(0, w - obj.length);
          const l = Math.floor(pad / 2);
          return ch.repeat(l) + obj + ch.repeat(pad - l);
        });
        case "ljust": return makeBuiltin("ljust", (args) => obj.padEnd(toIntExact(args[0], line), String(args[1] ?? " ")));
        case "rjust": return makeBuiltin("rjust", (args) => obj.padStart(toIntExact(args[0], line), String(args[1] ?? " ")));
        case "format": return makeBuiltin("format", (args) => {
          let auto = 0;
          return obj.replace(/\{([^}]*)\}/g, (_, inner: string) => {
            const [idxPart, spec] = inner.split(":");
            const idx = idxPart ? parseInt(idxPart, 10) : auto++;
            return formatPyVal(args[idx] ?? null, spec ?? "", line);
          });
        });
      }
    }

    if (isObj(obj)) {
      if (obj.__t === "module") {
        if (name in obj.attrs) return obj.attrs[name];
        throw exc("AttributeError", `module '${obj.name}' has no attribute '${name}'`, line);
      }
      if (obj.__t === "inst") {
        if (name in obj.attrs) return obj.attrs[name];
        const m = lookupClassAttr(obj.cls, name);
        if (m !== undefined) {
          if (isObj(m) && (m.__t === "func" || m.__t === "builtin")) return { __t: "bound", self: obj, fn: m };
          return m;
        }
        throw exc("AttributeError", `'${obj.cls.name}' object has no attribute '${name}'`, line);
      }
      if (obj.__t === "class") {
        const m = lookupClassAttr(obj, name);
        if (m !== undefined) return m;
        throw exc("AttributeError", `type object '${obj.name}' has no attribute '${name}'`, line);
      }
      if (obj.__t === "list") {
        switch (name) {
          case "append": return makeBuiltin("append", (a) => { obj.v.push(a[0]); return null; });
          case "extend": return makeBuiltin("extend", (a) => { obj.v.push(...toArray(a[0], line)); return null; });
          case "insert": return makeBuiltin("insert", (a) => {
            let idx = toIntExact(a[0], line);
            if (idx < 0) idx = Math.max(0, obj.v.length + idx);
            obj.v.splice(idx, 0, a[1]);
            return null;
          });
          case "pop": return makeBuiltin("pop", (a) => {
            if (!obj.v.length) throw exc("IndexError", "pop from empty list", line);
            let idx = a.length ? toIntExact(a[0], line) : obj.v.length - 1;
            if (idx < 0) idx += obj.v.length;
            if (idx < 0 || idx >= obj.v.length) throw exc("IndexError", "pop index out of range", line);
            return obj.v.splice(idx, 1)[0];
          });
          case "remove": return makeBuiltin("remove", (a) => {
            const idx = obj.v.findIndex((x) => pyEqual(x, a[0]));
            if (idx < 0) throw exc("ValueError", "list.remove(x): x not in list", line);
            obj.v.splice(idx, 1);
            return null;
          });
          case "clear": return makeBuiltin("clear", () => { obj.v.length = 0; return null; });
          case "index": return makeBuiltin("index", (a) => {
            const idx = obj.v.findIndex((x) => pyEqual(x, a[0]));
            if (idx < 0) throw exc("ValueError", `${pyRepr(a[0])} is not in list`, line);
            return BigInt(idx);
          });
          case "count": return makeBuiltin("count", (a) => BigInt(obj.v.filter((x) => pyEqual(x, a[0])).length));
          case "reverse": return makeBuiltin("reverse", () => { obj.v.reverse(); return null; });
          case "copy": return makeBuiltin("copy", () => ({ __t: "list", v: [...obj.v] }));
          case "sort": return makeBuiltin("sort", (_, kw) => {
            const keyFn = kw.key;
            const rev = kw.reverse ? pyBool(kw.reverse) : false;
            const mapped = obj.v.map((item) => ({
              item,
              key: keyFn && keyFn !== null ? callPy(keyFn, [item], {}, line) : item,
            }));
            mapped.sort((a, b) => (rev ? -1 : 1) * pyCmp(a.key, b.key, line));
            obj.v.splice(0, obj.v.length, ...mapped.map((m) => m.item));
            return null;
          });
        }
      }
      if (obj.__t === "tuple") {
        if (name === "count") return makeBuiltin("count", (a) => BigInt(obj.v.filter((x) => pyEqual(x, a[0])).length));
        if (name === "index") return makeBuiltin("index", (a) => {
          const idx = obj.v.findIndex((x) => pyEqual(x, a[0]));
          if (idx < 0) throw exc("ValueError", "tuple.index(x): x not in tuple", line);
          return BigInt(idx);
        });
      }
      if (obj.__t === "dict") {
        switch (name) {
          case "keys": return makeBuiltin("keys", () => ({ __t: "list", v: Array.from(obj.m.values()).map((e) => e.k) }));
          case "values": return makeBuiltin("values", () => ({ __t: "list", v: Array.from(obj.m.values()).map((e) => e.v) }));
          case "items": return makeBuiltin("items", () => ({ __t: "list", v: Array.from(obj.m.values()).map((e) => ({ __t: "tuple", v: [e.k, e.v] })) }));
          case "get": return makeBuiltin("get", (a) => obj.m.get(hashKey(a[0], line))?.v ?? (a[1] ?? null));
          case "pop": return makeBuiltin("pop", (a) => {
            const hk = hashKey(a[0], line);
            const ent = obj.m.get(hk);
            if (ent) { obj.m.delete(hk); return ent.v; }
            if (a.length > 1) return a[1];
            throw exc("KeyError", pyRepr(a[0]), line);
          });
          case "setdefault": return makeBuiltin("setdefault", (a) => {
            const hk = hashKey(a[0], line);
            const ent = obj.m.get(hk);
            if (ent) return ent.v;
            const dv = a[1] ?? null;
            obj.m.set(hk, { k: a[0], v: dv });
            return dv;
          });
          case "update": return makeBuiltin("update", (a, kw) => {
            if (a[0] && isObj(a[0]) && a[0].__t === "dict") {
              for (const [k, ent] of a[0].m) obj.m.set(k, { ...ent });
            }
            for (const [k, v] of Object.entries(kw)) obj.m.set("S:" + k, { k, v });
            return null;
          });
          case "clear": return makeBuiltin("clear", () => { obj.m.clear(); return null; });
          case "copy": return makeBuiltin("copy", () => ({ __t: "dict", m: new Map(obj.m) }));
        }
      }
      if (obj.__t === "set") {
        switch (name) {
          case "add": return makeBuiltin("add", (a) => { obj.m.set(hashKey(a[0], line), a[0]); return null; });
          case "remove": return makeBuiltin("remove", (a) => {
            const hk = hashKey(a[0], line);
            if (!obj.m.has(hk)) throw exc("KeyError", pyRepr(a[0]), line);
            obj.m.delete(hk);
            return null;
          });
          case "discard": return makeBuiltin("discard", (a) => { obj.m.delete(hashKey(a[0], line)); return null; });
          case "clear": return makeBuiltin("clear", () => { obj.m.clear(); return null; });
          case "union": return makeBuiltin("union", (a) => {
            const m = new Map(obj.m);
            for (const x of toArray(a[0], line)) m.set(hashKey(x, line), x);
            return { __t: "set", m };
          });
          case "intersection": return makeBuiltin("intersection", (a) => {
            const other = new Set(toArray(a[0], line).map((x) => hashKey(x, line)));
            const m = new Map<string, PyVal>();
            for (const [k, v] of obj.m) if (other.has(k)) m.set(k, v);
            return { __t: "set", m };
          });
          case "difference": return makeBuiltin("difference", (a) => {
            const other = new Set(toArray(a[0], line).map((x) => hashKey(x, line)));
            const m = new Map<string, PyVal>();
            for (const [k, v] of obj.m) if (!other.has(k)) m.set(k, v);
            return { __t: "set", m };
          });
        }
      }
    }
    throw exc("AttributeError", `'${pyTypeName(obj)}' object has no attribute '${name}'`, line);
  }

  function getSubscript(obj: PyVal, idxExpr: Expr, env: Env, line: number): PyVal {
    if (idxExpr.t === "slice") {
      const lo = idxExpr.lo ? toIntExact(evalExpr(idxExpr.lo, env), line) : null;
      const hi = idxExpr.hi ? toIntExact(evalExpr(idxExpr.hi, env), line) : null;
      const st = idxExpr.st ? toIntExact(evalExpr(idxExpr.st, env), line) : null;
      if (typeof obj === "string") {
        const chars = Array.from(obj);
        const [a, b, s] = sliceBounds(lo, hi, st, chars.length, line);
        let res = "";
        for (let i = a; s > 0 ? i < b : i > b; i += s) res += chars[i];
        return res;
      }
      if (isObj(obj) && (obj.__t === "list" || obj.__t === "tuple")) {
        const [a, b, s] = sliceBounds(lo, hi, st, obj.v.length, line);
        const res: PyVal[] = [];
        for (let i = a; s > 0 ? i < b : i > b; i += s) res.push(obj.v[i]);
        return obj.__t === "tuple" ? { __t: "tuple", v: res } : { __t: "list", v: res };
      }
      throw exc("TypeError", `'${pyTypeName(obj)}' object is not subscriptable`, line);
    }

    const idxVal = evalExpr(idxExpr, env);
    if (isObj(obj) && obj.__t === "dict") {
      const hk = hashKey(idxVal, line);
      const ent = obj.m.get(hk);
      if (!ent) throw exc("KeyError", pyRepr(idxVal), line);
      return ent.v;
    }
    const i0 = toIntExact(idxVal, line);
    if (typeof obj === "string") {
      const chars = Array.from(obj);
      const idx = i0 < 0 ? chars.length + i0 : i0;
      if (idx < 0 || idx >= chars.length) throw exc("IndexError", "string index out of range", line);
      return chars[idx];
    }
    if (isObj(obj) && (obj.__t === "list" || obj.__t === "tuple")) {
      const idx = i0 < 0 ? obj.v.length + i0 : i0;
      if (idx < 0 || idx >= obj.v.length) throw exc("IndexError", `${obj.__t} index out of range`, line);
      return obj.v[idx];
    }
    if (isObj(obj) && obj.__t === "range") {
      const len = rangeLen(obj);
      const idx = i0 < 0 ? len + i0 : i0;
      if (idx < 0 || idx >= len) throw exc("IndexError", "range object index out of range", line);
      return BigInt(obj.start + idx * obj.step);
    }
    throw exc("TypeError", `'${pyTypeName(obj)}' object is not subscriptable`, line);
  }

  function assignTarget(target: Expr, val: PyVal, env: Env, line: number): void {
    if (target.t === "name") {
      env.set(target.id, val);
      return;
    }
    if (target.t === "attr") {
      const obj = evalExpr(target.o, env);
      if (isObj(obj) && obj.__t === "inst") {
        obj.attrs[target.name] = val;
        return;
      }
      throw exc("AttributeError", `'${pyTypeName(obj)}' object has no attribute '${target.name}'`, line);
    }
    if (target.t === "sub") {
      const obj = evalExpr(target.o, env);
      const key = evalExpr(target.idx, env);
      if (isObj(obj) && obj.__t === "dict") {
        obj.m.set(hashKey(key, line), { k: key, v: val });
        return;
      }
      if (isObj(obj) && obj.__t === "list") {
        let idx = toIntExact(key, line);
        if (idx < 0) idx += obj.v.length;
        if (idx < 0 || idx >= obj.v.length) throw exc("IndexError", "list assignment index out of range", line);
        obj.v[idx] = val;
        return;
      }
      throw exc("TypeError", `'${pyTypeName(obj)}' object does not support item assignment`, line);
    }
    if (target.t === "tuple" || target.t === "list") {
      const items = toArray(val, line);
      const starIdx = target.items.findIndex((x) => x.t === "star");
      if (starIdx < 0) {
        if (items.length !== target.items.length) {
          throw exc("ValueError", `not enough/too many values to unpack (expected ${target.items.length}, got ${items.length})`, line);
        }
        target.items.forEach((tg, i) => assignTarget(tg, items[i], env, line));
      } else {
        const minNeed = target.items.length - 1;
        if (items.length < minNeed) throw exc("ValueError", `not enough values to unpack`, line);
        const tailCount = target.items.length - 1 - starIdx;
        for (let i = 0; i < starIdx; i++) assignTarget(target.items[i], items[i], env, line);
        const st = target.items[starIdx];
        if (st.t === "star") {
          assignTarget(st.e, { __t: "list", v: items.slice(starIdx, items.length - tailCount) }, env, line);
        }
        for (let j = 0; j < tailCount; j++) {
          assignTarget(target.items[starIdx + 1 + j], items[items.length - tailCount + j], env, line);
        }
      }
      return;
    }
    throw exc("SyntaxError", "cannot assign to target", line);
  }

  function runCompGens(
    gens: { target: Expr; iter: Expr; ifs: Expr[] }[],
    idx: number,
    env: Env,
    emit: (e: Env) => void,
    line: number,
  ): void {
    if (idx >= gens.length) {
      emit(env);
      return;
    }
    const g = gens[idx];
    const items = toArray(evalExpr(g.iter, env), line);
    const sub = new Env(env, globalEnv);
    for (const item of items) {
      tick(line);
      assignTarget(g.target, item, sub, line);
      let ok = true;
      for (const cond of g.ifs) {
        if (!pyBool(evalExpr(cond, sub))) {
          ok = false;
          break;
        }
      }
      if (ok) runCompGens(gens, idx + 1, sub, emit, line);
    }
  }

  function evalFParts(parts: FPart[], env: Env, line: number): string {
    let res = "";
    for (const part of parts) {
      if (part.lit !== undefined) {
        res += part.lit;
        continue;
      }
      if (!part.e) continue;
      let val = evalExpr(part.e, env);
      if (part.label) res += part.label;
      if (part.conv === "r") val = pyRepr(val);
      else if (part.conv === "s") val = pyStr(val);
      const spec = part.spec ? evalFParts(part.spec, env, line) : "";
      res += part.label && !part.conv && !spec ? pyRepr(val) : formatPyVal(val, spec, line);
    }
    return res;
  }

  function evalExpr(e: Expr, env: Env, yields?: PyVal[]): PyVal {
    tick(e.line);
    switch (e.t) {
      case "num": return e.v;
      case "str": return e.v;
      case "const": return e.v;
      case "fstr": return evalFParts(e.parts, env, e.line);
      case "name": {
        const v = env.get(e.id);
        if (v === undefined) throw exc("NameError", `name '${e.id}' is not defined`, e.line);
        return v;
      }
      case "list": {
        const items: PyVal[] = [];
        for (const x of e.items) {
          if (x.t === "star") items.push(...toArray(evalExpr(x.e, env), e.line));
          else items.push(evalExpr(x, env));
        }
        return { __t: "list", v: items };
      }
      case "tuple": {
        const items: PyVal[] = [];
        for (const x of e.items) {
          if (x.t === "star") items.push(...toArray(evalExpr(x.e, env), e.line));
          else items.push(evalExpr(x, env));
        }
        return { __t: "tuple", v: items };
      }
      case "set": {
        const m = new Map<string, PyVal>();
        for (const x of e.items) {
          if (x.t === "star") {
            for (const it of toArray(evalExpr(x.e, env), e.line)) m.set(hashKey(it, e.line), it);
          } else {
            const v = evalExpr(x, env);
            m.set(hashKey(v, e.line), v);
          }
        }
        return { __t: "set", m };
      }
      case "dict": {
        const m = new Map<string, { k: PyVal; v: PyVal }>();
        for (let i = 0; i < e.keys.length; i++) {
          const kExpr = e.keys[i];
          const v = evalExpr(e.vals[i], env);
          if (kExpr === null) {
            if (isObj(v) && v.__t === "dict") {
              for (const [hk, ent] of v.m) m.set(hk, { ...ent });
            } else throw exc("TypeError", `'${pyTypeName(v)}' object is not a mapping`, e.line);
          } else {
            const k = evalExpr(kExpr, env);
            m.set(hashKey(k, e.line), { k, v });
          }
        }
        return { __t: "dict", m };
      }
      case "un": {
        const v = evalExpr(e.e, env);
        if (e.op === "not") return !pyBool(v);
        if (e.op === "+") {
          if (typeof v === "boolean") return v ? 1n : 0n;
          if (isNum(v)) return v;
        }
        if (e.op === "-") {
          if (typeof v === "boolean") return v ? -1n : 0n;
          if (typeof v === "bigint") return -v;
          if (typeof v === "number") return -v;
        }
        if (e.op === "~" && (typeof v === "bigint" || typeof v === "boolean")) {
          return ~(typeof v === "boolean" ? (v ? 1n : 0n) : v);
        }
        throw exc("TypeError", `bad operand type for unary ${e.op}: '${pyTypeName(v)}'`, e.line);
      }
      case "bin": return evalBin(e.op, evalExpr(e.l, env), evalExpr(e.r, env), e.line);
      case "bool": {
        const l = evalExpr(e.l, env);
        if (e.op === "and") return pyBool(l) ? evalExpr(e.r, env) : l;
        return pyBool(l) ? l : evalExpr(e.r, env);
      }
      case "cmp": {
        let left = evalExpr(e.first, env);
        for (let i = 0; i < e.ops.length; i++) {
          const op = e.ops[i];
          const right = evalExpr(e.rest[i], env);
          let ok = false;
          if (op === "==") ok = pyEqual(left, right);
          else if (op === "!=") ok = !pyEqual(left, right);
          else if (op === "<") ok = pyCmp(left, right, e.line) < 0;
          else if (op === "<=") ok = pyCmp(left, right, e.line) <= 0;
          else if (op === ">") ok = pyCmp(left, right, e.line) > 0;
          else if (op === ">=") ok = pyCmp(left, right, e.line) >= 0;
          else if (op === "in") ok = pyIn(left, right, e.line);
          else if (op === "not in") ok = !pyIn(left, right, e.line);
          else if (op === "is") ok = left === right;
          else if (op === "is not") ok = left !== right;
          if (!ok) return false;
          left = right;
        }
        return true;
      }
      case "ifx": return pyBool(evalExpr(e.c, env)) ? evalExpr(e.a, env) : evalExpr(e.b, env);
      case "walrus": {
        const v = evalExpr(e.e, env);
        env.set(e.name, v);
        return v;
      }
      case "attr": return getMethod(evalExpr(e.o, env), e.name, e.line);
      case "sub": return getSubscript(evalExpr(e.o, env), e.idx, env, e.line);
      case "call": {
        const fn = evalExpr(e.f, env);
        const args: PyVal[] = [];
        const kw: Record<string, PyVal> = {};
        for (const a of e.args) {
          if (a.k === "pos") args.push(evalExpr(a.e, env));
          else if (a.k === "star") args.push(...toArray(evalExpr(a.e, env), e.line));
          else if (a.k === "kw" && a.name) kw[a.name] = evalExpr(a.e, env);
          else if (a.k === "dstar") {
            const d = evalExpr(a.e, env);
            if (!isObj(d) || d.__t !== "dict") throw exc("TypeError", "argument after ** must be a mapping", e.line);
            for (const ent of d.m.values()) kw[String(ent.k)] = ent.v;
          }
        }
        return callPy(fn, args, kw, e.line);
      }
      case "lambda": {
        const defs = e.params.map((p) => (p.def ? evalExpr(p.def, env) : undefined));
        return {
          __t: "func",
          name: "<lambda>",
          params: e.params,
          defs,
          body: [{ t: "return", e: e.body, line: e.line }],
          closure: env,
          globals: new Set(),
          nonlocals: new Set(),
          isGen: false,
        };
      }
      case "comp": {
        if (e.kind === "dict" && e.val) {
          const m = new Map<string, { k: PyVal; v: PyVal }>();
          runCompGens(e.gens, 0, env, (sub) => {
            const k = evalExpr(e.elt, sub);
            const v = evalExpr(e.val!, sub);
            m.set(hashKey(k, e.line), { k, v });
          }, e.line);
          return { __t: "dict", m };
        }
        if (e.kind === "set") {
          const m = new Map<string, PyVal>();
          runCompGens(e.gens, 0, env, (sub) => {
            const v = evalExpr(e.elt, sub);
            m.set(hashKey(v, e.line), v);
          }, e.line);
          return { __t: "set", m };
        }
        const items: PyVal[] = [];
        runCompGens(e.gens, 0, env, (sub) => {
          items.push(evalExpr(e.elt, sub));
        }, e.line);
        if (e.kind === "gen") return { __t: "gen", items, idx: 0 };
        return { __t: "list", v: items };
      }
      case "yield": {
        const v = e.e ? evalExpr(e.e, env) : null;
        if (yields) yields.push(v);
        return null;
      }
      default:
        throw exc("RuntimeError", "Biểu thức chưa được hỗ trợ", e.line);
    }
  }

  function collectScopeMeta(stmts: Stmt[]): { globals: Set<string>; nonlocals: Set<string>; isGen: boolean } {
    const globals = new Set<string>();
    const nonlocals = new Set<string>();
    let isGen = false;
    const walkExpr = (ex: Expr | null | undefined) => {
      if (!ex) return;
      if (ex.t === "yield") isGen = true;
    };
    const walk = (list: Stmt[]) => {
      for (const s of list) {
        if (s.t === "global") s.names.forEach((n) => globals.add(n));
        else if (s.t === "nonlocal") s.names.forEach((n) => nonlocals.add(n));
        else if (s.t === "expr") walkExpr(s.e);
        else if (s.t === "return") walkExpr(s.e);
        else if (s.t === "if") { walk(s.body); walk(s.orelse); }
        else if (s.t === "while" || s.t === "for") { walk(s.body); walk(s.orelse); }
        else if (s.t === "try") { walk(s.body); s.handlers.forEach((h) => walk(h.body)); walk(s.orelse); walk(s.final); }
        else if (s.t === "with") walk(s.body);
      }
    };
    walk(stmts);
    return { globals, nonlocals, isGen };
  }

  function execBlock(stmts: Stmt[], env: Env, yields?: PyVal[]): void {
    for (const s of stmts) {
      tick(s.line);
      switch (s.t) {
        case "pass":
          break;
        case "break":
          throw new PyRuntimeSignal("break");
        case "continue":
          throw new PyRuntimeSignal("continue");
        case "return":
          throw new PyRuntimeSignal("return", s.e ? evalExpr(s.e, env) : null);
        case "global":
          s.names.forEach((n) => env.declaredGlobals.add(n));
          break;
        case "nonlocal":
          s.names.forEach((n) => env.declaredNonlocals.add(n));
          break;
        case "expr":
          evalExpr(s.e, env, yields);
          break;
        case "assign": {
          const val = evalExpr(s.value, env);
          for (const tg of s.targets) assignTarget(tg, val, env, s.line);
          break;
        }
        case "ann":
          if (s.value) assignTarget(s.target, evalExpr(s.value, env), env, s.line);
          break;
        case "aug": {
          const cur = evalExpr(s.target, env);
          const rhs = evalExpr(s.value, env);
          assignTarget(s.target, evalBin(s.op, cur, rhs, s.line), env, s.line);
          break;
        }
        case "if":
          execBlock(pyBool(evalExpr(s.cond, env)) ? s.body : s.orelse, env, yields);
          break;
        case "while": {
          let broke = false;
          while (pyBool(evalExpr(s.cond, env))) {
            tick(s.line);
            try {
              execBlock(s.body, env, yields);
            } catch (sig) {
              if (sig instanceof PyRuntimeSignal) {
                if (sig.kind === "continue") continue;
                if (sig.kind === "break") {
                  broke = true;
                  break;
                }
              }
              throw sig;
            }
          }
          if (!broke && s.orelse.length) execBlock(s.orelse, env, yields);
          break;
        }
        case "for": {
          const items = toArray(evalExpr(s.iter, env), s.line);
          let broke = false;
          for (const item of items) {
            tick(s.line);
            assignTarget(s.target, item, env, s.line);
            try {
              execBlock(s.body, env, yields);
            } catch (sig) {
              if (sig instanceof PyRuntimeSignal) {
                if (sig.kind === "continue") continue;
                if (sig.kind === "break") {
                  broke = true;
                  break;
                }
              }
              throw sig;
            }
          }
          if (!broke && s.orelse.length) execBlock(s.orelse, env, yields);
          break;
        }
        case "def": {
          const defs = s.params.map((p) => (p.def ? evalExpr(p.def, env) : undefined));
          const meta = collectScopeMeta(s.body);
          let fn: PyVal = {
            __t: "func",
            name: s.name,
            params: s.params,
            defs,
            body: s.body,
            closure: env,
            globals: meta.globals,
            nonlocals: meta.nonlocals,
            isGen: meta.isGen,
          };
          for (let i = s.decos.length - 1; i >= 0; i--) {
            fn = callPy(evalExpr(s.decos[i], env), [fn], {}, s.line);
          }
          env.set(s.name, fn);
          break;
        }
        case "class": {
          const bases = s.bases.map((b) => evalExpr(b, env)).filter((x): x is PyClass => isObj(x) && x.__t === "class");
          const clsEnv = new Env(env, globalEnv);
          execBlock(s.body, clsEnv);
          const attrs: Record<string, PyVal> = {};
          for (const [k, v] of clsEnv.vars) attrs[k] = v;
          env.set(s.name, { __t: "class", name: s.name, bases, attrs });
          break;
        }
        case "del":
          for (const tg of s.targets) {
            if (tg.t === "name") {
              if (!env.del(tg.id)) throw exc("NameError", `name '${tg.id}' is not defined`, s.line);
            } else if (tg.t === "sub") {
              const obj = evalExpr(tg.o, env);
              const k = evalExpr(tg.idx, env);
              if (isObj(obj) && obj.__t === "list") {
                let idx = toIntExact(k, s.line);
                if (idx < 0) idx += obj.v.length;
                if (idx < 0 || idx >= obj.v.length) throw exc("IndexError", "list assignment index out of range", s.line);
                obj.v.splice(idx, 1);
              } else if (isObj(obj) && obj.__t === "dict") {
                const hk = hashKey(k, s.line);
                if (!obj.m.has(hk)) throw exc("KeyError", pyRepr(k), s.line);
                obj.m.delete(hk);
              }
            }
          }
          break;
        case "assert":
          if (!pyBool(evalExpr(s.cond, env))) {
            throw exc("AssertionError", s.msg ? pyStr(evalExpr(s.msg, env)) : "", s.line);
          }
          break;
        case "raise":
          if (s.e) {
            const ev = evalExpr(s.e, env);
            if (isObj(ev) && ev.__t === "exc") throw new PyRuntimeSignal("raise", undefined, ev);
            if (isObj(ev) && ev.__t === "inst") {
              const msg = ev.attrs.msg;
              throw exc(ev.cls.name, typeof msg === "string" ? msg : "", s.line);
            }
            throw exc("Exception", pyStr(ev), s.line);
          }
          throw exc("RuntimeError", "No active exception to reraise", s.line);
        case "try": {
          let caught = false;
          try {
            execBlock(s.body, env, yields);
          } catch (sig) {
            if (!(sig instanceof PyRuntimeSignal) || sig.kind !== "raise" || !sig.exc) throw sig;
            caught = true;
            let matched = false;
            for (const h of s.handlers) {
              let match = h.type === null;
              if (!match && h.type) {
                const ht = evalExpr(h.type, env);
                if (isObj(ht) && ht.__t === "tuple") {
                  match = ht.v.some((t) => isObj(t) && t.__t === "class" && (t.name === sig.exc!.type || t.name === "Exception"));
                } else if (isObj(ht) && ht.__t === "class") {
                  match = ht.name === sig.exc.type || ht.name === "Exception" || ht.name === "BaseException";
                }
              }
              if (match) {
                matched = true;
                if (h.name) env.set(h.name, sig.exc);
                execBlock(h.body, env, yields);
                break;
              }
            }
            if (!matched) {
              if (s.final.length) execBlock(s.final, env, yields);
              throw sig;
            }
          } finally {
            if (s.final.length) execBlock(s.final, env, yields);
          }
          if (!caught && s.orelse.length) execBlock(s.orelse, env, yields);
          break;
        }
        case "import":
          for (const item of s.names) {
            const mod = loadModule(item.name, s.line);
            env.set(item.as ?? item.name.split(".")[0], mod);
          }
          break;
        case "from": {
          const mod = loadModule(s.module, s.line);
          if (s.names === "*") {
            for (const [k, v] of Object.entries(mod.attrs)) {
              if (!k.startsWith("_")) env.set(k, v);
            }
          } else {
            for (const item of s.names) {
              if (!(item.name in mod.attrs)) throw exc("ImportError", `cannot import name '${item.name}' from '${s.module}'`, s.line);
              env.set(item.as ?? item.name, mod.attrs[item.name]);
            }
          }
          break;
        }
        case "with": {
          for (const item of s.items) {
            const ctx = evalExpr(item.e, env);
            if (item.as) assignTarget(item.as, ctx, env, s.line);
          }
          execBlock(s.body, env, yields);
          break;
        }
      }
    }
  }

  // ---- Turtle + Math + Random modules ----
  const moveTurtle = (dist: number) => {
    const rad = (tState.heading * Math.PI) / 180;
    const nx = tState.x + dist * Math.cos(rad);
    const ny = tState.y + dist * Math.sin(rad);
    if (tState.penDown) {
      strokes.push({ kind: "line", x1: tState.x, y1: tState.y, x2: nx, y2: ny, color: tState.color, width: tState.width });
    }
    tState.x = nx;
    tState.y = ny;
  };

  const turtleAttrs: Record<string, PyVal> = {};
  const setPenColor = (args: PyVal[], line: number) => {
    if (args.length === 1 && typeof args[0] === "string") tState.color = args[0];
    else if (args.length >= 3) {
      const r = Math.round(toNum(args[0], line));
      const g = Math.round(toNum(args[1], line));
      const b = Math.round(toNum(args[2], line));
      const scale = r <= 1 && g <= 1 && b <= 1 ? 255 : 1;
      tState.color = `rgb(${Math.round(r * scale)}, ${Math.round(g * scale)}, ${Math.round(b * scale)})`;
    }
  };
  const turtleFns: Record<string, PyBuiltin["fn"]> = {
    forward: (a, _, l) => { moveTurtle(toNum(a[0], l)); return null; },
    fd: (a, _, l) => { moveTurtle(toNum(a[0], l)); return null; },
    backward: (a, _, l) => { moveTurtle(-toNum(a[0], l)); return null; },
    bk: (a, _, l) => { moveTurtle(-toNum(a[0], l)); return null; },
    back: (a, _, l) => { moveTurtle(-toNum(a[0], l)); return null; },
    right: (a, _, l) => { tState.heading -= toNum(a[0], l); return null; },
    rt: (a, _, l) => { tState.heading -= toNum(a[0], l); return null; },
    left: (a, _, l) => { tState.heading += toNum(a[0], l); return null; },
    lt: (a, _, l) => { tState.heading += toNum(a[0], l); return null; },
    penup: () => { tState.penDown = false; return null; },
    pu: () => { tState.penDown = false; return null; },
    up: () => { tState.penDown = false; return null; },
    pendown: () => { tState.penDown = true; return null; },
    pd: () => { tState.penDown = true; return null; },
    down: () => { tState.penDown = true; return null; },
    goto: (a, _, l) => {
      const nx = toNum(a[0], l), ny = toNum(a[1], l);
      if (tState.penDown) strokes.push({ kind: "line", x1: tState.x, y1: tState.y, x2: nx, y2: ny, color: tState.color, width: tState.width });
      tState.x = nx; tState.y = ny;
      return null;
    },
    setpos: (a, kw, l) => turtleFns.goto(a, kw, l),
    setposition: (a, kw, l) => turtleFns.goto(a, kw, l),
    setx: (a, _, l) => turtleFns.goto([a[0], tState.y], {}, l),
    sety: (a, _, l) => turtleFns.goto([tState.x, a[0]], {}, l),
    setheading: (a, _, l) => { tState.heading = toNum(a[0], l); return null; },
    seth: (a, kw, l) => turtleFns.setheading(a, kw, l),
    home: () => {
      if (tState.penDown) strokes.push({ kind: "line", x1: tState.x, y1: tState.y, x2: 0, y2: 0, color: tState.color, width: tState.width });
      tState.x = 0; tState.y = 0; tState.heading = 0;
      return null;
    },
    circle: (a, _, l) => {
      const radius = toNum(a[0], l);
      const extent = a[1] !== undefined ? toNum(a[1], l) : 360;
      const stepsN = a[2] !== undefined ? Math.max(4, toIntExact(a[2], l)) : Math.max(18, Math.round(Math.abs(extent) / 8));
      const dAng = extent / stepsN;
      const dLen = (2 * Math.PI * Math.abs(radius) * Math.abs(extent)) / (360 * stepsN);
      const sign = radius >= 0 ? 1 : -1;
      for (let i = 0; i < stepsN; i++) {
        tState.heading += sign * (dAng / 2);
        moveTurtle(dLen);
        tState.heading += sign * (dAng / 2);
      }
      return null;
    },
    dot: (a, _, l) => {
      const size = a[0] !== undefined ? toNum(a[0], l) : Math.max(4, tState.width + 4);
      const col = typeof a[1] === "string" ? a[1] : tState.color;
      strokes.push({ kind: "dot", x1: tState.x, y1: tState.y, color: col, width: size, size });
      return null;
    },
    pencolor: (a, _, l) => { if (!a.length) return tState.color; setPenColor(a, l); return null; },
    fillcolor: (a) => { if (typeof a[0] === "string") tState.fillColor = a[0]; return null; },
    color: (a, _, l) => { setPenColor(a, l); if (typeof a[1] === "string") tState.fillColor = a[1]; return null; },
    pensize: (a, _, l) => { tState.width = Math.max(1, toNum(a[0], l)); return null; },
    width: (a, kw, l) => turtleFns.pensize(a, kw, l),
    speed: (a, _, l) => { tState.speed = a.length ? toNum(a[0], l) : tState.speed; return null; },
    bgcolor: (a) => { if (typeof a[0] === "string") tState.bgcolor = a[0]; return null; },
    title: () => null,
    begin_fill: () => null,
    end_fill: () => null,
    hideturtle: () => { tState.visible = false; return null; },
    ht: () => { tState.visible = false; return null; },
    showturtle: () => { tState.visible = true; return null; },
    st: () => { tState.visible = true; return null; },
    clear: () => { strokes.length = 0; return null; },
    reset: () => { strokes.length = 0; tState.x = 0; tState.y = 0; tState.heading = 0; return null; },
    xcor: () => tState.x,
    ycor: () => tState.y,
    heading: () => tState.heading,
    isdown: () => tState.penDown,
    write: (a, kw) => {
      const txt = pyStr(a[0] ?? "");
      const align = typeof kw.align === "string" ? kw.align : "left";
      let font = '600 15px "Montserrat", sans-serif';
      if (isObj(kw.font) && kw.font.__t === "tuple") {
        const fam = String(kw.font.v[0] ?? "Montserrat");
        const sz = Number(kw.font.v[1] ?? 15);
        const wt = String(kw.font.v[2] ?? "normal");
        font = `${wt} ${sz}px "${fam}", sans-serif`;
      }
      strokes.push({ kind: "text", x1: tState.x, y1: tState.y, color: tState.color, width: tState.width, text: txt, align, font });
      return null;
    },
    ontimer: (a, _, l) => {
      timerCallback = a[0] ?? null;
      timerDelay = a[1] !== undefined ? Math.max(16, toNum(a[1], l)) : 40;
      return null;
    },
    done: () => null,
    mainloop: () => null,
    exitonclick: () => null,
  };
  for (const [k, fn] of Object.entries(turtleFns)) turtleAttrs[k] = makeBuiltin(k, fn);
  const turtleMod: PyModule = { __t: "module", name: "turtle", attrs: turtleAttrs };
  turtleAttrs.Turtle = makeBuiltin("Turtle", () => turtleMod);
  turtleAttrs.Screen = makeBuiltin("Screen", () => turtleMod);

  const mathAttrs: Record<string, PyVal> = {
    pi: Math.PI,
    e: Math.E,
    tau: Math.PI * 2,
    inf: Infinity,
    nan: NaN,
    sqrt: makeBuiltin("sqrt", (a, _, l) => { const n = toNum(a[0], l); if (n < 0) throw exc("ValueError", "math domain error", l); return Math.sqrt(n); }),
    isqrt: makeBuiltin("isqrt", (a, _, l) => BigInt(Math.floor(Math.sqrt(toNum(a[0], l))))),
    pow: makeBuiltin("pow", (a, _, l) => Math.pow(toNum(a[0], l), toNum(a[1], l))),
    fabs: makeBuiltin("fabs", (a, _, l) => Math.abs(toNum(a[0], l))),
    floor: makeBuiltin("floor", (a, _, l) => BigInt(Math.floor(toNum(a[0], l)))),
    ceil: makeBuiltin("ceil", (a, _, l) => BigInt(Math.ceil(toNum(a[0], l)))),
    trunc: makeBuiltin("trunc", (a, _, l) => BigInt(Math.trunc(toNum(a[0], l)))),
    sin: makeBuiltin("sin", (a, _, l) => Math.sin(toNum(a[0], l))),
    cos: makeBuiltin("cos", (a, _, l) => Math.cos(toNum(a[0], l))),
    tan: makeBuiltin("tan", (a, _, l) => Math.tan(toNum(a[0], l))),
    asin: makeBuiltin("asin", (a, _, l) => Math.asin(toNum(a[0], l))),
    acos: makeBuiltin("acos", (a, _, l) => Math.acos(toNum(a[0], l))),
    atan: makeBuiltin("atan", (a, _, l) => Math.atan(toNum(a[0], l))),
    atan2: makeBuiltin("atan2", (a, _, l) => Math.atan2(toNum(a[0], l), toNum(a[1], l))),
    radians: makeBuiltin("radians", (a, _, l) => (toNum(a[0], l) * Math.PI) / 180),
    degrees: makeBuiltin("degrees", (a, _, l) => (toNum(a[0], l) * 180) / Math.PI),
    log: makeBuiltin("log", (a, _, l) => a[1] !== undefined ? Math.log(toNum(a[0], l)) / Math.log(toNum(a[1], l)) : Math.log(toNum(a[0], l))),
    log10: makeBuiltin("log10", (a, _, l) => Math.log10(toNum(a[0], l))),
    log2: makeBuiltin("log2", (a, _, l) => Math.log2(toNum(a[0], l))),
    exp: makeBuiltin("exp", (a, _, l) => Math.exp(toNum(a[0], l))),
    hypot: makeBuiltin("hypot", (a, _, l) => Math.hypot(...a.map((x) => toNum(x, l)))),
    isnan: makeBuiltin("isnan", (a, _, l) => Number.isNaN(toNum(a[0], l))),
    isinf: makeBuiltin("isinf", (a, _, l) => !Number.isFinite(toNum(a[0], l)) && !Number.isNaN(toNum(a[0], l))),
    gcd: makeBuiltin("gcd", (a, _, l) => {
      const g = (x: bigint, y: bigint): bigint => (y === 0n ? (x < 0n ? -x : x) : g(y, x % y));
      return a.reduce<bigint>((acc, v) => g(acc, BigInt(toIntExact(v, l))), 0n);
    }),
    lcm: makeBuiltin("lcm", (a, _, l) => {
      const g = (x: bigint, y: bigint): bigint => (y === 0n ? (x < 0n ? -x : x) : g(y, x % y));
      return a.reduce<bigint>((acc, v) => {
        const bv = BigInt(toIntExact(v, l));
        return acc === 0n || bv === 0n ? 0n : (acc * bv) / g(acc, bv);
      }, 1n);
    }),
    factorial: makeBuiltin("factorial", (a, _, l) => {
      const n = toIntExact(a[0], l);
      if (n < 0) throw exc("ValueError", "factorial() not defined for negative values", l);
      let r = 1n;
      for (let i = 2n; i <= BigInt(n); i++) r *= i;
      return r;
    }),
    comb: makeBuiltin("comb", (a, _, l) => {
      const n = toIntExact(a[0], l), k = toIntExact(a[1], l);
      if (k < 0 || k > n) return 0n;
      let r = 1n;
      for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * BigInt(n - i + 1)) / BigInt(i);
      return r;
    }),
  };

  let randSeed = 123456789;
  const randNext = () => {
    randSeed = (randSeed * 1664525 + 1013904223) >>> 0;
    return randSeed / 4294967296;
  };
  let seeded = false;
  const randFloat = () => (seeded ? randNext() : Math.random());

  const randomAttrs: Record<string, PyVal> = {
    seed: makeBuiltin("seed", (a, _, l) => { seeded = true; randSeed = a[0] !== undefined ? toIntExact(a[0], l) >>> 0 : 12345; return null; }),
    random: makeBuiltin("random", () => randFloat()),
    uniform: makeBuiltin("uniform", (a, _, l) => { const lo = toNum(a[0], l), hi = toNum(a[1], l); return lo + randFloat() * (hi - lo); }),
    randint: makeBuiltin("randint", (a, _, l) => { const lo = toIntExact(a[0], l), hi = toIntExact(a[1], l); return BigInt(lo + Math.floor(randFloat() * (hi - lo + 1))); }),
    randrange: makeBuiltin("randrange", (a, _, l) => {
      const start = a.length > 1 ? toIntExact(a[0], l) : 0;
      const stop = a.length > 1 ? toIntExact(a[1], l) : toIntExact(a[0], l);
      const step = a.length > 2 ? toIntExact(a[2], l) : 1;
      const count = Math.max(1, Math.ceil((stop - start) / step));
      return BigInt(start + Math.floor(randFloat() * count) * step);
    }),
    choice: makeBuiltin("choice", (a, _, l) => {
      const arr = toArray(a[0], l);
      if (!arr.length) throw exc("IndexError", "Cannot choose from an empty sequence", l);
      return arr[Math.floor(randFloat() * arr.length)];
    }),
    shuffle: makeBuiltin("shuffle", (a, _, l) => {
      if (!isObj(a[0]) || a[0].__t !== "list") throw exc("TypeError", "shuffle requires a list", l);
      const arr = a[0].v;
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(randFloat() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return null;
    }),
    sample: makeBuiltin("sample", (a, _, l) => {
      const arr = toArray(a[0], l);
      const k = toIntExact(a[1], l);
      if (k < 0 || k > arr.length) throw exc("ValueError", "Sample larger than population", l);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(randFloat() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return { __t: "list", v: arr.slice(0, k) };
    }),
  };

  function loadModule(name: string, line: number): PyModule {
    const base = name.split(".")[0];
    if (base === "math") return { __t: "module", name: "math", attrs: mathAttrs };
    if (base === "random") return { __t: "module", name: "random", attrs: randomAttrs };
    if (base === "turtle") return turtleMod;
    if (base === "sys") return { __t: "module", name: "sys", attrs: { maxsize: BigInt(Number.MAX_SAFE_INTEGER), version: "3.12 (Trình duyệt)" } };
    if (base === "time") return { __t: "module", name: "time", attrs: { time: makeBuiltin("time", () => Date.now() / 1000), sleep: makeBuiltin("sleep", () => null) } };
    throw exc("ModuleNotFoundError", `No module named '${name}' (chỉ hỗ trợ math, random, turtle offline; bật Pyodide 3.12 nếu cần thêm thư viện)`, line);
  }

  // ---- Builtins ----
  const builtins: Record<string, PyVal> = {
    print: makeBuiltin("print", (args, kw) => {
      const sep = kw.sep === null ? " " : typeof kw.sep === "string" ? kw.sep : " ";
      const end = kw.end === null ? "\n" : typeof kw.end === "string" ? kw.end : "\n";
      out += args.map((a) => pyStr(a)).join(sep) + end;
      return null;
    }),
    input: makeBuiltin("input", (args) => {
      if (echoPrompt && args[0] !== undefined) out += pyStr(args[0]);
      if (stdinIdx < stdinLines.length) return stdinLines[stdinIdx++];
      return "";
    }),
    len: makeBuiltin("len", (a, _, l) => {
      const v = a[0];
      if (typeof v === "string") return BigInt(Array.from(v).length);
      if (isObj(v)) {
        if (v.__t === "list" || v.__t === "tuple") return BigInt(v.v.length);
        if (v.__t === "dict" || v.__t === "set") return BigInt(v.m.size);
        if (v.__t === "range") return BigInt(rangeLen(v));
      }
      throw exc("TypeError", `object of type '${pyTypeName(v)}' has no len()`, l);
    }),
    range: makeBuiltin("range", (a, _, l) => {
      if (a.length === 1) return { __t: "range", start: 0, stop: toIntExact(a[0], l), step: 1 };
      if (a.length === 2) return { __t: "range", start: toIntExact(a[0], l), stop: toIntExact(a[1], l), step: 1 };
      const step = toIntExact(a[2], l);
      if (step === 0) throw exc("ValueError", "range() arg 3 must not be zero", l);
      return { __t: "range", start: toIntExact(a[0], l), stop: toIntExact(a[1], l), step };
    }),
    int: makeBuiltin("int", (a, _, l) => {
      if (!a.length) return 0n;
      const v = a[0];
      if (typeof v === "bigint") return v;
      if (typeof v === "boolean") return v ? 1n : 0n;
      if (typeof v === "number") return BigInt(Math.trunc(v));
      if (typeof v === "string") {
        const base = a[1] !== undefined ? toIntExact(a[1], l) : 10;
        const s = v.trim();
        if (base === 10) {
          if (!/^[+-]?\d+$/.test(s)) throw exc("ValueError", `invalid literal for int() with base 10: ${pyRepr(v)}`, l);
          return BigInt(s);
        }
        const parsed = parseInt(s, base);
        if (Number.isNaN(parsed)) throw exc("ValueError", `invalid literal for int() with base ${base}: ${pyRepr(v)}`, l);
        return BigInt(parsed);
      }
      throw exc("TypeError", `int() argument must be a string or a real number, not '${pyTypeName(v)}'`, l);
    }),
    float: makeBuiltin("float", (a, _, l) => {
      if (!a.length) return 0.0;
      const v = a[0];
      if (isNum(v)) return toNum(v, l);
      if (typeof v === "string") {
        const s = v.trim().toLowerCase();
        if (s === "inf" || s === "+inf" || s === "infinity") return Infinity;
        if (s === "-inf" || s === "-infinity") return -Infinity;
        if (s === "nan") return NaN;
        const n = Number(s);
        if (s === "" || Number.isNaN(n)) throw exc("ValueError", `could not convert string to float: ${pyRepr(v)}`, l);
        return n;
      }
      throw exc("TypeError", `float() argument must be a string or a real number, not '${pyTypeName(v)}'`, l);
    }),
    str: makeBuiltin("str", (a) => (a.length ? pyStr(a[0]) : "")),
    bool: makeBuiltin("bool", (a) => (a.length ? pyBool(a[0]) : false)),
    list: makeBuiltin("list", (a, _, l) => ({ __t: "list", v: a.length ? toArray(a[0], l) : [] })),
    tuple: makeBuiltin("tuple", (a, _, l) => ({ __t: "tuple", v: a.length ? toArray(a[0], l) : [] })),
    set: makeBuiltin("set", (a, _, l) => {
      const m = new Map<string, PyVal>();
      if (a.length) for (const x of toArray(a[0], l)) m.set(hashKey(x, l), x);
      return { __t: "set", m };
    }),
    dict: makeBuiltin("dict", (a, kw, l) => {
      const m = new Map<string, { k: PyVal; v: PyVal }>();
      if (a.length) {
        const first = a[0];
        if (isObj(first) && first.__t === "dict") {
          for (const [k, ent] of first.m) m.set(k, { ...ent });
        } else {
          for (const item of toArray(first, l)) {
            const pair = toArray(item, l);
            m.set(hashKey(pair[0], l), { k: pair[0], v: pair[1] });
          }
        }
      }
      for (const [k, v] of Object.entries(kw)) m.set("S:" + k, { k, v });
      return { __t: "dict", m };
    }),
    abs: makeBuiltin("abs", (a, _, l) => {
      const v = a[0];
      if (typeof v === "bigint") return v < 0n ? -v : v;
      if (typeof v === "boolean") return v ? 1n : 0n;
      if (typeof v === "number") return Math.abs(v);
      throw exc("TypeError", `bad operand type for abs(): '${pyTypeName(v)}'`, l);
    }),
    round: makeBuiltin("round", (a, _, l) => {
      const v = a[0];
      if (a[1] === undefined) {
        if (typeof v === "bigint") return v;
        return BigInt(Math.round(toNum(v, l)));
      }
      const nd = toIntExact(a[1], l);
      const factor = Math.pow(10, nd);
      return Math.round((toNum(v, l) + Number.EPSILON) * factor) / factor;
    }),
    pow: makeBuiltin("pow", (a, _, l) => evalBin("**", a[0], a[1], l)),
    divmod: makeBuiltin("divmod", (a, _, l) => ({
      __t: "tuple",
      v: [evalBin("//", a[0], a[1], l), evalBin("%", a[0], a[1], l)],
    })),
    min: makeBuiltin("min", (a, _, l) => {
      const items = a.length === 1 ? toArray(a[0], l) : a;
      if (!items.length) throw exc("ValueError", "min() iterable argument is empty", l);
      return items.reduce((best, x) => (pyCmp(x, best, l) < 0 ? x : best));
    }),
    max: makeBuiltin("max", (a, _, l) => {
      const items = a.length === 1 ? toArray(a[0], l) : a;
      if (!items.length) throw exc("ValueError", "max() iterable argument is empty", l);
      return items.reduce((best, x) => (pyCmp(x, best, l) > 0 ? x : best));
    }),
    sum: makeBuiltin("sum", (a, _, l) => {
      const items = toArray(a[0], l);
      let acc: PyVal = a[1] ?? 0n;
      for (const x of items) acc = evalBin("+", acc, x, l);
      return acc;
    }),
    sorted: makeBuiltin("sorted", (a, kw, l) => {
      const items = toArray(a[0], l);
      const keyFn = kw.key;
      const rev = kw.reverse ? pyBool(kw.reverse) : false;
      const mapped = items.map((item) => ({
        item,
        key: keyFn && keyFn !== null ? callPy(keyFn, [item], {}, l) : item,
      }));
      mapped.sort((x, y) => (rev ? -1 : 1) * pyCmp(x.key, y.key, l));
      return { __t: "list", v: mapped.map((m) => m.item) };
    }),
    reversed: makeBuiltin("reversed", (a, _, l) => ({ __t: "list", v: toArray(a[0], l).reverse() })),
    enumerate: makeBuiltin("enumerate", (a, _, l) => {
      const start = a[1] !== undefined ? toIntExact(a[1], l) : 0;
      const items = toArray(a[0], l).map((v, i) => ({ __t: "tuple" as const, v: [BigInt(start + i), v] }));
      return { __t: "list", v: items };
    }),
    zip: makeBuiltin("zip", (a, _, l) => {
      if (!a.length) return { __t: "list", v: [] };
      const lists = a.map((x) => toArray(x, l));
      const len = Math.min(...lists.map((x) => x.length));
      const res: PyVal[] = [];
      for (let i = 0; i < len; i++) res.push({ __t: "tuple", v: lists.map((x) => x[i]) });
      return { __t: "list", v: res };
    }),
    map: makeBuiltin("map", (a, _, l) => {
      const fn = a[0];
      const lists = a.slice(1).map((x) => toArray(x, l));
      const len = Math.min(...lists.map((x) => x.length));
      const res: PyVal[] = [];
      for (let i = 0; i < len; i++) res.push(callPy(fn, lists.map((x) => x[i]), {}, l));
      return { __t: "gen", items: res, idx: 0 };
    }),
    filter: makeBuiltin("filter", (a, _, l) => {
      const fn = a[0];
      const arr = toArray(a[1], l);
      const res = arr.filter((x) => (fn === null ? pyBool(x) : pyBool(callPy(fn, [x], {}, l))));
      return { __t: "gen", items: res, idx: 0 };
    }),
    any: makeBuiltin("any", (a, _, l) => toArray(a[0], l).some(pyBool)),
    all: makeBuiltin("all", (a, _, l) => toArray(a[0], l).every(pyBool)),
    ord: makeBuiltin("ord", (a, _, l) => {
      if (typeof a[0] !== "string" || Array.from(a[0]).length !== 1) throw exc("TypeError", "ord() expected a character", l);
      return BigInt(a[0].codePointAt(0)!);
    }),
    chr: makeBuiltin("chr", (a, _, l) => String.fromCodePoint(toIntExact(a[0], l))),
    bin: makeBuiltin("bin", (a, _, l) => {
      const n = toIntExact(a[0], l);
      return n < 0 ? "-0b" + (-n).toString(2) : "0b" + n.toString(2);
    }),
    oct: makeBuiltin("oct", (a, _, l) => {
      const n = toIntExact(a[0], l);
      return n < 0 ? "-0o" + (-n).toString(8) : "0o" + n.toString(8);
    }),
    hex: makeBuiltin("hex", (a, _, l) => {
      const n = toIntExact(a[0], l);
      return n < 0 ? "-0x" + (-n).toString(16) : "0x" + n.toString(16);
    }),
    repr: makeBuiltin("repr", (a) => pyRepr(a[0])),
    format: makeBuiltin("format", (a, _, l) => formatPyVal(a[0], String(a[1] ?? ""), l)),
    type: makeBuiltin("type", (a) => `<class '${pyTypeName(a[0])}'>`),
    isinstance: makeBuiltin("isinstance", (a) => {
      const t = a[1];
      const actual = pyTypeName(a[0]);
      if (typeof t === "string") return t.includes(`'${actual}'`);
      if (isObj(t) && t.__t === "builtin") return t.name === actual;
      if (isObj(t) && t.__t === "class") return actual === t.name;
      return false;
    }),
    id: makeBuiltin("id", () => 1000n),
    next: makeBuiltin("next", (a, _, l) => {
      const g = a[0];
      if (isObj(g) && g.__t === "gen") {
        if (g.idx < g.items.length) return g.items[g.idx++];
        if (a.length > 1) return a[1];
        throw exc("StopIteration", "", l);
      }
      throw exc("TypeError", `'${pyTypeName(g)}' object is not an iterator`, l);
    }),
  };

  for (const exName of ["Exception", "BaseException", "ValueError", "TypeError", "IndexError", "KeyError", "ZeroDivisionError", "NameError", "RuntimeError", "AssertionError"]) {
    builtins[exName] = makeBuiltin(exName, (a, _, l) => ({ __t: "exc", type: exName, msg: a[0] ? pyStr(a[0]) : "", line: l }));
  }

  for (const [k, v] of Object.entries(builtins)) globalEnv.vars.set(k, v);

  let error: string | null = null;
  try {
    execBlock(ast, globalEnv);
  } catch (err) {
    if (err instanceof PyRuntimeSignal && err.exc) {
      error = `${err.exc.type}: ${err.exc.msg}${err.exc.line ? ` (dòng ${err.exc.line})` : ""}`;
    } else {
      error = String(err);
    }
  }

  let stepTimer: PythonRunResult["stepTimer"] | undefined;
  if (timerCallback && !error) {
    const cb = timerCallback;
    stepTimer = () => {
      try {
        callPy(cb, [], {}, 0);
        return { strokes: [...strokes], state: { ...tState }, delayMs: timerDelay };
      } catch {
        return null;
      }
    };
  }

  const durationMs = Math.round((performance.now() - t0) * 100) / 100;
  return {
    stdout: out,
    stderr: error ?? "",
    error,
    turtleStrokes: strokes,
    turtleState: tState,
    durationMs,
    engine: "browser",
    hasTimer: Boolean(timerCallback),
    stepTimer,
  };
}

// ---- Optional online Pyodide 3.12 bridge ----
interface PyodideLike {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdin: (opts: { stdin: () => string | undefined }) => void;
  setStdout: (opts: { batched: (msg: string) => void }) => void;
  setStderr: (opts: { batched: (msg: string) => void }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (opts?: { indexURL?: string }) => Promise<PyodideLike>;
  }
}

let pyodideInstance: PyodideLike | null = null;
let pyodideLoading: Promise<PyodideLike> | null = null;

export function isPyodideReady(): boolean {
  return pyodideInstance !== null;
}

export async function loadPyodideRuntime(): Promise<void> {
  if (pyodideInstance) return;
  if (pyodideLoading) {
    await pyodideLoading;
    return;
  }
  pyodideLoading = (async () => {
    if (!window.loadPyodide) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("Không thể tải Pyodide từ CDN (kiểm tra kết nối mạng)."));
        document.head.appendChild(s);
      });
    }
    if (!window.loadPyodide) throw new Error("Pyodide loader không khả dụng.");
    const inst = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/" });
    pyodideInstance = inst;
    return inst;
  })();
  try {
    await pyodideLoading;
  } catch (e) {
    pyodideLoading = null;
    throw e;
  }
}

export async function runWithPyodide(code: string, stdin = ""): Promise<PythonRunResult> {
  const t0 = performance.now();
  if (!pyodideInstance) await loadPyodideRuntime();
  const py = pyodideInstance!;
  const lines = stdin.replace(/\r\n?/g, "\n").split("\n");
  let idx = 0;
  let out = "";
  let errOut = "";
  py.setStdin({ stdin: () => (idx < lines.length ? lines[idx++] : "") });
  py.setStdout({ batched: (msg) => { out += msg + "\n"; } });
  py.setStderr({ batched: (msg) => { errOut += msg + "\n"; } });
  let error: string | null = null;
  try {
    await py.runPythonAsync(code);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    errOut += error;
  }
  return {
    stdout: out,
    stderr: errOut,
    error,
    turtleStrokes: [],
    turtleState: {
      x: 0,
      y: 0,
      heading: 0,
      penDown: true,
      color: "#38bdf8",
      fillColor: "#38bdf8",
      width: 2,
      visible: false,
      bgcolor: "#090d16",
      speed: 0,
    },
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
    engine: "pyodide",
    hasTimer: false,
  };
}
