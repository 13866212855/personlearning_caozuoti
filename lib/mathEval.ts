// 纯 TypeScript 数学表达式安全解析与等价性判定（无 eval / Function）

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNC_NAMES = new Set(['sqrt', 'ln', 'log', 'abs', 'sin', 'cos', 'tan', 'exp']);

export function normalizeMathInput(raw: string): string {
  if (!raw) return '';
  let s = String(raw).trim();
  // 全角转半角常见符号
  s = s
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/［|【/g, '(')
    .replace(/］|】/g, ')')
    .replace(/＋/g, '+')
    .replace(/－|—|−/g, '-')
    .replace(/×|·|•/g, '*')
    .replace(/÷/g, '/')
    .replace(/＝/g, '=')
    .replace(/，/g, ',')
    .replace(/；/g, ';')
    .replace(/\s+/g, '');

  // LaTeX 常见语法简化
  for (let i = 0; i < 4; i++) {
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
  }
  s = s
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\times/g, '*')
    .replace(/\\cdot/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi/gi, 'pi')
    .replace(/π/g, 'pi')
    .replace(/\\ln/g, 'ln')
    .replace(/\\log/g, 'log')
    .replace(/\\sin/g, 'sin')
    .replace(/\\cos/g, 'cos')
    .replace(/\\tan/g, 'tan')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√([0-9]+(?:\.[0-9]+)?|[a-zA-Z])/g, 'sqrt($1)')
    .replace(/\^\{([^{}]+)\}/g, '^($1)')
    .replace(/_\{([^{}]+)\}/g, '$1')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')');

  // 隐式乘法补全：数字或右括号后接左括号/字母
  // 如: 3x -> 3*x, 2(x+1) -> 2*(x+1), (x+1)(x-1) -> (x+1)*(x-1), 2sqrt(3) -> 2*sqrt(3)
  s = s.replace(/(\d|\))(\(|[a-zA-Z])/g, '$1*$2');
  // 单字母变量紧邻左括号(非函数名) 或 字母紧邻数字
  // e.g. x(x+1) -> x*(x+1), 但保留 sqrt(, ln(, log(, abs(, sin(, cos(, tan(, exp(
  s = s.replace(/([a-zA-Z]+)\(/g, (_m, word: string) => {
    const low = word.toLowerCase();
    if (FUNC_NAMES.has(low)) return `${low}(`;
    // 拆分末尾变量与函数? 简单情况例如 xsqrt -> x*sqrt, 或 xn -> x*n
    for (const fn of FUNC_NAMES) {
      if (low.endsWith(fn) && low.length > fn.length) {
        const prefix = low.slice(0, low.length - fn.length);
        return `${prefix.split('').join('*')}*${fn}(`;
      }
    }
    return `${word.split('').join('*')}*(`;
  });

  // 如 xln -> x*ln 已处理了带括号的; 处理 x2 -> x^2? 不主动改幂，但拆分双字母变量如 xy -> x*y（保留 pi, exp, sqrt 等）
  s = s.replace(/[a-zA-Z]+/g, (word) => {
    const low = word.toLowerCase();
    if (FUNC_NAMES.has(low) || low === 'pi') return low;
    if (low.length === 1) return low;
    return low.split('').join('*');
  });

  return s;
}

function tokenize(expr: string): Token[] | null {
  const s = normalizeMathInput(expr);
  if (!s) return null;
  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (ch >= '0' && ch <= '9' || ch === '.') {
      let j = i;
      let dotCount = 0;
      while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || s[j] === '.')) {
        if (s[j] === '.') dotCount++;
        j++;
      }
      if (dotCount > 1) return null;
      const num = Number(s.slice(i, j));
      if (!Number.isFinite(num)) return null;
      tokens.push({ type: 'num', value: num });
      i = j;
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let j = i;
      while (
        j < s.length &&
        ((s[j] >= 'a' && s[j] <= 'z') || (s[j] >= 'A' && s[j] <= 'Z'))
      ) {
        j++;
      }
      tokens.push({ type: 'ident', value: s.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    return null;
  }

  return tokens;
}

export function evaluateMathExpr(
  expr: string,
  vars: Record<string, number> = {}
): number | null {
  const tokens = tokenize(expr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  function peek(): Token | undefined {
    return tokens![pos];
  }

  function consume(): Token {
    return tokens![pos++];
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      const t = peek();
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;
    while (true) {
      const t = peek();
      if (t?.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if (t.value === '/') {
          if (Math.abs(right) < 1e-12) return null;
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }

  function parsePower(): number | null {
    const base = parseUnary();
    if (base === null) return null;
    const t = peek();
    if (t?.type === 'op' && t.value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const val = Math.pow(base, exp);
      return Number.isFinite(val) ? val : null;
    }
    return base;
  }

  function parseUnary(): number | null {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      if (val === null) return null;
      return t.value === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number | null {
    const t = peek();
    if (!t) return null;

    if (t.type === 'num') {
      consume();
      return t.value;
    }

    if (t.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (val === null) return null;
      const close = peek();
      if (close?.type !== 'rparen') return null;
      consume();
      return val;
    }

    if (t.type === 'ident') {
      consume();
      const name = t.value;
      if (FUNC_NAMES.has(name)) {
        const open = peek();
        if (open?.type !== 'lparen') return null;
        consume();
        const arg = parseExpression();
        if (arg === null) return null;
        const close = peek();
        if (close?.type !== 'rparen') return null;
        consume();
        let res = NaN;
        if (name === 'sqrt') res = arg >= -1e-12 ? Math.sqrt(Math.max(0, arg)) : NaN;
        else if (name === 'ln') res = arg > 1e-12 ? Math.log(arg) : NaN;
        else if (name === 'log') res = arg > 1e-12 ? Math.log10(arg) : NaN;
        else if (name === 'abs') res = Math.abs(arg);
        else if (name === 'sin') res = Math.sin(arg);
        else if (name === 'cos') res = Math.cos(arg);
        else if (name === 'tan') res = Math.tan(arg);
        else if (name === 'exp') res = Math.exp(arg);
        return Number.isFinite(res) ? res : null;
      }

      if (name in vars) return vars[name];
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      return null;
    }

    return null;
  }

  const out = parseExpression();
  if (out === null || pos !== tokens.length) return null;
  return out;
}

export function areMathExprEqual(
  actualRaw: string,
  expectedRaw: string,
  vars: string[] = [],
  tol = 1e-5
): boolean {
  const actual = String(actualRaw || '').trim();
  const expected = String(expectedRaw || '').trim();
  if (!actual || !expected) return false;

  if (normalizeMathInput(actual) === normalizeMathInput(expected)) {
    return true;
  }

  if (vars.length === 0) {
    const va = evaluateMathExpr(actual);
    const ve = evaluateMathExpr(expected);
    if (va === null || ve === null) return false;
    return Math.abs(va - ve) <= tol * Math.max(1, Math.abs(ve));
  }

  // 针对自变量进行多点采样等价检测
  const sampleGrid: Array<Record<string, number>> = [];
  if (vars.length === 1 && vars[0] === 'n') {
    for (const nVal of [1, 2, 3, 4, 5, 7]) {
      sampleGrid.push({ n: nVal });
    }
  } else if (vars.length === 1) {
    const vName = vars[0];
    for (const val of [0.37, 0.83, 1.41, 2.27, 3.19, -0.63]) {
      sampleGrid.push({ [vName]: val });
    }
  } else {
    const pts = [
      [0.41, 0.73],
      [1.23, -0.57],
      [-0.81, 1.49],
      [2.11, 0.93],
      [1.77, 2.31],
      [-1.33, -0.71],
    ];
    for (const [a, b] of pts) {
      sampleGrid.push({ [vars[0]]: a, [vars[1]]: b });
    }
  }

  let validCount = 0;
  for (const env of sampleGrid) {
    const va = evaluateMathExpr(actual, env);
    const ve = evaluateMathExpr(expected, env);
    if (va === null && ve === null) continue;
    if (va === null || ve === null) return false;
    if (Math.abs(va - ve) > tol * Math.max(1, Math.abs(ve))) {
      return false;
    }
    validCount++;
  }
  return validCount >= 3;
}

export function areMathSetsEqual(
  actualRaw: string,
  expectedRaw: string,
  tol = 1e-5
): boolean {
  const splitParts = (raw: string) =>
    String(raw || '')
      .replace(/，|；|;|、|\s+/g, ',')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const actParts = splitParts(actualRaw);
  const expParts = splitParts(expectedRaw);
  if (actParts.length !== expParts.length || expParts.length === 0) {
    return false;
  }

  const actVals = actParts.map((p) => evaluateMathExpr(p));
  const expVals = expParts.map((p) => evaluateMathExpr(p));
  if (actVals.some((v) => v === null) || expVals.some((v) => v === null)) {
    return false;
  }

  const sortedA = [...(actVals as number[])].sort((a, b) => a - b);
  const sortedE = [...(expVals as number[])].sort((a, b) => a - b);
  return sortedA.every(
    (v, idx) => Math.abs(v - sortedE[idx]) <= tol * Math.max(1, Math.abs(sortedE[idx]))
  );
}

/**
 * 比较两个含 "=" 的解析几何 / 直线方程是否等价（支持移项与整体非零倍放缩）
 * 例如: x^2/4 + y^2/3 = 1 等价于 3x^2 + 4y^2 = 12
 * 例如: y = 9x - 15 等价于 9x - y - 15 = 0
 */
export function areEquationsEqual(
  actualEqRaw: string,
  expectedEqRaw: string,
  vars: string[] = ['x', 'y'],
  tol = 1e-4
): boolean {
  const splitEq = (s: string): [string, string] | null => {
    const clean = normalizeMathInput(s);
    const parts = clean.split('=');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    return [parts[0], parts[1]];
  };

  const act = splitEq(actualEqRaw);
  const exp = splitEq(expectedEqRaw);
  if (!act || !exp) return false;

  const actDiffExpr = `(${act[0]})-(${act[1]})`;
  const expDiffExpr = `(${exp[0]})-(${exp[1]})`;

  const pts = [
    [0.47, 0.89],
    [1.31, -0.63],
    [-0.73, 1.57],
    [2.19, 1.13],
    [-1.41, -0.83],
    [0.91, 2.37],
  ];

  const ratios: number[] = [];
  for (const [vx, vy] of pts) {
    const env: Record<string, number> = {
      [vars[0] || 'x']: vx,
      [vars[1] || 'y']: vy,
    };
    const va = evaluateMathExpr(actDiffExpr, env);
    const ve = evaluateMathExpr(expDiffExpr, env);
    if (va === null || ve === null) return false;
    if (Math.abs(ve) < 1e-6) {
      if (Math.abs(va) > tol) return false;
      continue;
    }
    ratios.push(va / ve);
  }

  if (ratios.length < 3) return false;
  const baseRatio = ratios[0];
  if (Math.abs(baseRatio) < 1e-8) return false;
  return ratios.every(
    (r) => Math.abs(r - baseRatio) <= tol * Math.max(1, Math.abs(baseRatio))
  );
}

/**
 * 在三维立体几何建系题中，将基准三维坐标按学生选定的原点 O 与正交基向量 (ux, uy, uz)
 * 计算得出该点在学生坐标系下的理论坐标。
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function subVec3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function normVec3(v: Vec3): number {
  return Math.sqrt(dotVec3(v, v));
}

export function unitVec3(v: Vec3): Vec3 | null {
  const n = normVec3(v);
  if (n < 1e-9) return null;
  return { x: v.x / n, y: v.y / n, z: v.z / n };
}

export function isOrthogonalBasis(u1: Vec3, u2: Vec3, u3: Vec3): boolean {
  const a = unitVec3(u1);
  const b = unitVec3(u2);
  const c = unitVec3(u3);
  if (!a || !b || !c) return false;
  return (
    Math.abs(dotVec3(a, b)) < 1e-4 &&
    Math.abs(dotVec3(b, c)) < 1e-4 &&
    Math.abs(dotVec3(a, c)) < 1e-4
  );
}

export function parseAxisDirection(
  axisLabel: string,
  vertexMap: Map<string, Vec3>
): Vec3 | null {
  const clean = String(axisLabel || '').trim();
  if (!clean) return null;
  // 支持两点记法如 "DA"、"AB"、"DD1"、"A1B1"，拆分为起点和终点
  const sortedNames = Array.from(vertexMap.keys()).sort((a, b) => b.length - a.length);
  for (const fromName of sortedNames) {
    if (clean.startsWith(fromName)) {
      const rest = clean.slice(fromName.length);
      if (vertexMap.has(rest)) {
        return subVec3(vertexMap.get(rest)!, vertexMap.get(fromName)!);
      }
    }
  }
  return null;
}

export function projectPointToBasis(
  point: Vec3,
  origin: Vec3,
  u1: Vec3,
  u2: Vec3,
  u3: Vec3
): Vec3 | null {
  const ex = unitVec3(u1);
  const ey = unitVec3(u2);
  const ez = unitVec3(u3);
  if (!ex || !ey || !ez) return null;
  const d = subVec3(point, origin);
  return {
    x: dotVec3(d, ex),
    y: dotVec3(d, ey),
    z: dotVec3(d, ez),
  };
}
