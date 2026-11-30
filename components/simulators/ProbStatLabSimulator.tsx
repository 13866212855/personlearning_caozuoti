'use client';

import { useMemo } from 'react';
import { BarChart3, CheckCircle2, AlertTriangle, ScatterChart } from 'lucide-react';
import { evaluateMathExpr } from '@/lib/mathEval';
import type { ProbStatLabState } from '@/lib/types';

interface Props {
  value: ProbStatLabState;
  onChange: (next: ProbStatLabState) => void;
  readOnly?: boolean;
}

const INDEP_OPTIONS: Array<Exclude<ProbStatLabState['independenceConclusion'], ''>> = [
  '有99%把握有关',
  '有95%把握有关',
  '无充分理由认为有关',
];

export default function ProbStatLabSimulator({
  value,
  onChange,
  readOnly = false,
}: Props) {
  const isDist = value?.subMode !== 'regression_chi2';
  const distTable = useMemo(() => value?.distTable || [], [value?.distTable]);
  const scatterPoints = useMemo(() => value?.scatterPoints || [], [value?.scatterPoints]);

  // Distribution sum check
  const distEval = useMemo(() => {
    const parsed = distTable.map((c) => evaluateMathExpr(c.probExpr));
    const allValid = parsed.length > 0 && parsed.every((v) => v !== null && v >= 0 && v <= 1);
    const sum = parsed.reduce<number>((acc, v) => acc + (v ?? 0), 0);
    const normalized = allValid && Math.abs(sum - 1) <= 1e-3;
    return { parsed, allValid, sum, normalized };
  }, [distTable]);

  // Regression SVG calculations
  const regPlot = useMemo(() => {
    if (scatterPoints.length === 0) {
      return { xMin: 0, xMax: 10, yMin: 0, yMax: 10, bVal: null, aVal: null };
    }
    const xs = scatterPoints.map((p) => p.x);
    const ys = scatterPoints.map((p) => p.y);
    const xMin = Math.min(...xs) - 1;
    const xMax = Math.max(...xs, value?.predictTargetX ?? xs[0]) + 1;
    const yMin = Math.min(...ys) - 1;
    const yMax = Math.max(...ys) + 2;

    const bVal = evaluateMathExpr(value?.regSlopeB || '');
    const aVal = evaluateMathExpr(value?.regInterceptA || '');
    return { xMin, xMax, yMin, yMax, bVal, aVal };
  }, [scatterPoints, value?.predictTargetX, value?.regSlopeB, value?.regInterceptA]);

  const updateProb = (idx: number, probExpr: string) => {
    if (readOnly) return;
    const next = distTable.map((c, i) => (i === idx ? { ...c, probExpr } : c));
    onChange({ ...value, distTable: next });
  };

  if (isDist) {
    return (
      <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs font-semibold text-slate-900 truncate">
              {value?.problemTitle || '离散型随机变量分布列实验台'}
            </span>
          </div>
          <div className="text-xs font-mono tabular-nums flex items-center gap-1.5">
            {distEval.normalized ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ∑P_i = {distEval.sum.toFixed(3)}（归一化满足）
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                当前概率和 ∑P_i = {distEval.sum.toFixed(3)}（须等于 1）
              </span>
            )}
          </div>
        </div>

        {/* Distribution Table + Bar Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 space-y-3">
            <h4 className="text-xs font-semibold text-slate-800">
              1. 填写随机变量 X 的概率分布列（支持分数如 1/8 或小数）
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-center border-collapse">
                <tbody>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="py-2 px-3 text-left font-semibold text-slate-700 w-24 border-r border-slate-200">
                      X
                    </th>
                    {distTable.map((c, idx) => (
                      <td
                        key={`x-${idx}`}
                        className="py-2 px-2 font-mono font-bold text-slate-900"
                      >
                        {c.xLabel}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-white">
                    <th className="py-2.5 px-3 text-left font-semibold text-slate-700 border-r border-slate-200">
                      P
                    </th>
                    {distTable.map((c, idx) => (
                      <td key={`p-${idx}`} className="p-2">
                        <input
                          type="text"
                          disabled={readOnly}
                          placeholder="如 1/8"
                          value={c.probExpr || ''}
                          onChange={(e) => updateProb(idx, e.target.value)}
                          className="w-full min-w-[60px] h-8 px-2 rounded border border-slate-300 bg-white text-center font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Live Bar Chart SVG */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-[11px] text-slate-500 mb-1">分布列概率直方图实时预览</div>
              <svg viewBox="0 0 380 140" className="w-full h-32 select-none">
                <line x1={30} y1={115} x2={360} y2={115} stroke="#94a3b8" strokeWidth={1.2} />
                {distTable.map((col, idx) => {
                  const p = distEval.parsed[idx] ?? 0;
                  const clamped = Math.max(0, Math.min(1, p));
                  const barW = Math.min(44, 240 / Math.max(1, distTable.length));
                  const slotW = 310 / Math.max(1, distTable.length);
                  const bx = 40 + idx * slotW + (slotW - barW) / 2;
                  const bh = clamped * 85;
                  return (
                    <g key={idx}>
                      <rect
                        x={bx}
                        y={115 - bh}
                        width={barW}
                        height={bh}
                        rx={3}
                        fill="#4f46e5"
                        opacity={0.85}
                      />
                      <text
                        x={bx + barW / 2}
                        y={128}
                        textAnchor="middle"
                        fontSize={10.5}
                        fill="#334155"
                      >
                        X={col.xLabel}
                      </text>
                      {p > 0 && (
                        <text
                          x={bx + barW / 2}
                          y={110 - bh}
                          textAnchor="middle"
                          fontSize={9.5}
                          fill="#4338ca"
                        >
                          {p.toFixed(2)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-slate-800">
              2. 计算数学期望 E(X) 与方差 D(X)
            </h4>
            <label className="block">
              <span className="text-[11px] text-slate-500 block mb-1">
                数学期望 E(X) = ∑ x_i·P_i
              </span>
              <input
                type="text"
                disabled={readOnly}
                placeholder="例如 3/2 或 1.5"
                value={value?.expectationExpr || ''}
                onChange={(e) => onChange({ ...value, expectationExpr: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 block mb-1">
                方差 D(X) = ∑ (x_i - E(X))²·P_i
              </span>
              <input
                type="text"
                disabled={readOnly}
                placeholder="例如 3/4 或 0.75"
                value={value?.varianceExpr || ''}
                onChange={(e) => onChange({ ...value, varianceExpr: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  // regression_chi2 mode
  const W = 400;
  const H = 220;
  const PAD = 28;
  const rx = (x: number) =>
    PAD + ((x - regPlot.xMin) / Math.max(1e-6, regPlot.xMax - regPlot.xMin)) * (W - 2 * PAD);
  const ry = (y: number) =>
    H - PAD - ((y - regPlot.yMin) / Math.max(1e-6, regPlot.yMax - regPlot.yMin)) * (H - 2 * PAD);

  const hasContingency = Boolean(value?.contingency2x2);

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ScatterChart className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {value?.problemTitle || '线性回归与独立性检验实验台'}
          </span>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          样本点：{scatterPoints.length} 组
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Left: Scatter Plot & Sample Points */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-2.5">
          <h4 className="text-xs font-semibold text-slate-800">样本散点图与回归拟合预览</h4>
          {scatterPoints.length > 0 && (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 select-none">
                  <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#94a3b8" strokeWidth={1.2} />
                  <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="#94a3b8" strokeWidth={1.2} />

                  {/* Live regression line from student's bHat and aHat */}
                  {regPlot.bVal !== null && regPlot.aVal !== null && (
                    <line
                      x1={rx(regPlot.xMin)}
                      y1={ry(regPlot.bVal * regPlot.xMin + regPlot.aVal)}
                      x2={rx(regPlot.xMax)}
                      y2={ry(regPlot.bVal * regPlot.xMax + regPlot.aVal)}
                      stroke="#d97706"
                      strokeWidth={2}
                    />
                  )}

                  {scatterPoints.map((pt, i) => (
                    <g key={i}>
                      <circle cx={rx(pt.x)} cy={ry(pt.y)} r={4} fill="#4f46e5" />
                      <text
                        x={rx(pt.x) + 5}
                        y={ry(pt.y) - 5}
                        fontSize={9.5}
                        fill="#334155"
                      >
                        ({pt.x},{pt.y})
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-[11px] font-mono tabular-nums text-center border-collapse">
                  <tbody>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-1 px-2 text-left text-slate-600">x</th>
                      {scatterPoints.map((p, i) => (
                        <td key={i} className="py-1 px-2 text-slate-800">{p.x}</td>
                      ))}
                    </tr>
                    <tr className="bg-white">
                      <th className="py-1 px-2 text-left text-slate-600">y</th>
                      {scatterPoints.map((p, i) => (
                        <td key={i} className="py-1 px-2 text-slate-800">{p.y}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {hasContingency && value.contingency2x2 && (
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 space-y-1.5">
              <div className="text-xs font-semibold text-slate-800">2×2 列联表数据</div>
              <table className="w-full text-xs font-mono tabular-nums text-center border-collapse bg-white border border-slate-200">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 px-2 border-r border-slate-200">{value.contingency2x2[0][0]}</td>
                    <td className="py-1.5 px-2">{value.contingency2x2[0][1]}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 border-r border-slate-200">{value.contingency2x2[1][0]}</td>
                    <td className="py-1.5 px-2">{value.contingency2x2[1][1]}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Regression & Chi2 Inputs */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          {scatterPoints.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-800">
                1. 样本中心与最小二乘回归系数计算
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">x̄</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 3"
                    value={value?.xBar || ''}
                    onChange={(e) => onChange({ ...value, xBar: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">ȳ</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 7"
                    value={value?.yBar || ''}
                    onChange={(e) => onChange({ ...value, yBar: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">斜率 b̂</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 2.1"
                    value={value?.regSlopeB || ''}
                    onChange={(e) => onChange({ ...value, regSlopeB: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">截距 â</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 0.7"
                    value={value?.regInterceptA || ''}
                    onChange={(e) => onChange({ ...value, regInterceptA: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-slate-500 block mb-1">经验回归方程</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="例如 y = 2.1x + 0.7"
                    value={value?.regEquation || ''}
                    onChange={(e) => onChange({ ...value, regEquation: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">
                    {value?.predictTargetX !== undefined
                      ? `x=${value.predictTargetX} 预测值 ŷ`
                      : '预测值 ŷ'}
                  </span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 13.3"
                    value={value?.predictedY || ''}
                    onChange={(e) => onChange({ ...value, predictedY: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
              </div>
            </div>
          )}

          {(hasContingency || Boolean(value?.chi2Value)) && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-slate-800">2. χ² 独立性检验计算与判断</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">观测值 χ²</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="例如 6.635"
                    value={value?.chi2Value || ''}
                    onChange={(e) => onChange({ ...value, chi2Value: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
                  />
                </label>
                <div className="sm:col-span-2">
                  <span className="text-[11px] text-slate-500 block mb-1">独立性结论</span>
                  <div className="flex flex-wrap gap-1.5">
                    {INDEP_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={readOnly}
                        onClick={() => onChange({ ...value, independenceConclusion: opt })}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                          value?.independenceConclusion === opt
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
