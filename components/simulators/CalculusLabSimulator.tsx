'use client';

import { useMemo } from 'react';
import { TrendingUp, SlidersHorizontal } from 'lucide-react';
import { evaluateMathExpr } from '@/lib/mathEval';
import type { CalculusLabState, CalculusSignRow } from '@/lib/types';

interface Props {
  value: CalculusLabState;
  onChange: (next: CalculusLabState) => void;
  readOnly?: boolean;
}

function evalPresetFn(
  preset: CalculusLabState['curvePreset'],
  expressionDisplay: string,
  x: number
): number | null {
  if (!preset) return null;
  if (preset.kind === 'poly') {
    const coeffs = preset.coeffs || [];
    let sum = 0;
    for (let i = 0; i < coeffs.length; i++) {
      sum += coeffs[i] * Math.pow(x, i);
    }
    return Number.isFinite(sum) ? sum : null;
  }
  if (preset.kind === 'xlnx') {
    if (x <= 1e-4) return null;
    const c0 = preset.coeffs?.[0] ?? 1;
    const c1 = preset.coeffs?.[1] ?? 0;
    const c2 = preset.coeffs?.[2] ?? 0;
    const v = c0 * x * Math.log(x) + c1 * x + c2;
    return Number.isFinite(v) ? v : null;
  }
  if (preset.kind === 'exp_poly') {
    const c0 = preset.coeffs?.[0] ?? 0;
    const c1 = preset.coeffs?.[1] ?? 1;
    const c2 = preset.coeffs?.[2] ?? 0;
    const v = Math.exp(x) * (c0 + c1 * x + c2 * x * x);
    return Number.isFinite(v) ? v : null;
  }
  const eqIdx = expressionDisplay.indexOf('=');
  if (eqIdx >= 0) {
    return evaluateMathExpr(expressionDisplay.slice(eqIdx + 1), { x });
  }
  return null;
}

export default function CalculusLabSimulator({
  value,
  onChange,
  readOnly = false,
}: Props) {
  const xMin = value?.curvePreset?.xMin ?? -2.5;
  const xMax = value?.curvePreset?.xMax ?? 2.5;
  const probeX = typeof value?.probeX === 'number' ? value.probeX : 0;
  const signTable = useMemo(() => value?.signTable || [], [value?.signTable]);

  // Sample curve points and determine y-range
  const plotData = useMemo(() => {
    const samples: Array<{ x: number; y: number }> = [];
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = evalPresetFn(value?.curvePreset, value?.expressionDisplay || '', x);
      if (y !== null && Math.abs(y) < 1e4) {
        samples.push({ x, y });
      }
    }
    const ys = samples.map((s) => s.y);
    const minY = ys.length > 0 ? Math.min(...ys, 0) : -5;
    const maxY = ys.length > 0 ? Math.max(...ys, 0) : 5;
    const padY = Math.max(0.8, (maxY - minY) * 0.14);
    const yLo = minY - padY;
    const yHi = maxY + padY;

    // Probe y and numerical slope
    const py = evalPresetFn(value?.curvePreset, value?.expressionDisplay || '', probeX);
    const h = 1e-4;
    const yPlus = evalPresetFn(value?.curvePreset, value?.expressionDisplay || '', probeX + h);
    const yMinus = evalPresetFn(value?.curvePreset, value?.expressionDisplay || '', probeX - h);
    const slope =
      yPlus !== null && yMinus !== null ? (yPlus - yMinus) / (2 * h) : null;

    return { samples, yLo, yHi, py, slope };
  }, [value?.curvePreset, value?.expressionDisplay, xMin, xMax, probeX]);

  const W = 430;
  const H = 260;
  const PAD = 28;
  const sx = (x: number) => PAD + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * (W - 2 * PAD);
  const sy = (y: number) =>
    H - PAD - ((y - plotData.yLo) / Math.max(1e-6, plotData.yHi - plotData.yLo)) * (H - 2 * PAD);

  const curvePath = useMemo(() => {
    if (plotData.samples.length < 2) return '';
    const spanX = Math.max(1e-6, xMax - xMin);
    const spanY = Math.max(1e-6, plotData.yHi - plotData.yLo);
    return plotData.samples
      .map((p, i) => {
        const px = PAD + ((p.x - xMin) / spanX) * (W - 2 * PAD);
        const py = H - PAD - ((p.y - plotData.yLo) / spanY) * (H - 2 * PAD);
        return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(' ');
  }, [plotData, xMin, xMax]);

  const updateSignRow = (idx: number, patch: Partial<CalculusSignRow>) => {
    if (readOnly) return;
    const nextRows = signTable.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onChange({ ...value, signTable: nextRows });
  };

  const zeroInX = xMin <= 0 && xMax >= 0;
  const zeroInY = plotData.yLo <= 0 && plotData.yHi >= 0;

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TrendingUp className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {value?.problemTitle || '导数单调性与极值探索台'}
          </span>
        </div>
        <span className="text-xs font-mono text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
          {value?.expressionDisplay || 'f(x)'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Left: Function Curve & Interactive Tangent Slider */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">函数图像与实时切线</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-600">
              x₀ = {probeX.toFixed(2)}
              {plotData.py !== null ? ` · f(x₀) = ${plotData.py.toFixed(2)}` : ''}
              {plotData.slope !== null ? ` · k = ${plotData.slope.toFixed(2)}` : ''}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-52 select-none">
              {/* Axes */}
              {zeroInX && (
                <line
                  x1={sx(0)}
                  y1={PAD / 2}
                  x2={sx(0)}
                  y2={H - PAD / 2}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                />
              )}
              {zeroInY && (
                <line
                  x1={PAD / 2}
                  y1={sy(0)}
                  x2={W - PAD / 2}
                  y2={sy(0)}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                />
              )}

              {/* Closed interval shading if defined */}
              {value?.closedInterval && (
                <rect
                  x={sx(Math.max(xMin, value.closedInterval[0]))}
                  y={PAD / 2}
                  width={Math.max(
                    0,
                    sx(Math.min(xMax, value.closedInterval[1])) -
                      sx(Math.max(xMin, value.closedInterval[0]))
                  )}
                  height={H - PAD}
                  fill="rgba(79,70,229,0.06)"
                />
              )}

              {/* Function curve */}
              {curvePath && (
                <path d={curvePath} fill="none" stroke="#2563eb" strokeWidth={2.3} />
              )}

              {/* Tangent line at probeX */}
              {plotData.py !== null && plotData.slope !== null && (
                <>
                  <line
                    x1={sx(probeX - (xMax - xMin) * 0.25)}
                    y1={sy(plotData.py - plotData.slope * (xMax - xMin) * 0.25)}
                    x2={sx(probeX + (xMax - xMin) * 0.25)}
                    y2={sy(plotData.py + plotData.slope * (xMax - xMin) * 0.25)}
                    stroke="#d97706"
                    strokeWidth={1.8}
                    strokeDasharray="5 3"
                  />
                  <circle
                    cx={sx(probeX)}
                    cy={sy(plotData.py)}
                    r={4.5}
                    fill="#d97706"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                </>
              )}
            </svg>
          </div>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-medium">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                切点探索滑块 x₀
              </span>
              <span className="font-mono tabular-nums text-amber-700 font-semibold">
                {probeX.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              disabled={readOnly}
              min={xMin}
              max={xMax}
              step={0.1}
              value={probeX}
              onChange={(e) => onChange({ ...value, probeX: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </label>

          {/* Derivative & Critical Points */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800">1. 求导与驻点定位</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">导函数 f&apos;(x)</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 3x^2 - 3"
                  value={value?.derivativeExpr || ''}
                  onChange={(e) => onChange({ ...value, derivativeExpr: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">
                  驻点 x（多个逗号隔开）
                </span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 -1, 1"
                  value={value?.criticalPoints || ''}
                  onChange={(e) => onChange({ ...value, criticalPoints: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right: Sign Table + Tangent + Extrema/Bounds */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          {/* Step 2: Sign Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800">
              2. 导数正负符号与单调区间表
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-center border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <th className="py-2 px-2 font-medium text-left">区间 / 节点</th>
                    <th className="py-2 px-2 font-medium">f&apos;(x) 符号</th>
                    <th className="py-2 px-2 font-medium">单调性</th>
                    <th className="py-2 px-2 font-medium">极值标注</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {signTable.map((row, idx) => (
                    <tr key={`${row.intervalLabel}-${idx}`} className="bg-white">
                      <td className="py-2 px-2.5 text-left font-mono text-slate-800 font-medium">
                        {row.intervalLabel}
                      </td>
                      <td className="py-1.5 px-2">
                        <div className="inline-flex items-center gap-1">
                          {(['+', '-'] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              disabled={readOnly}
                              onClick={() => updateSignRow(idx, { fPrimeSign: s })}
                              className={`w-7 h-7 rounded border font-mono font-bold text-xs transition-colors ${
                                row.fPrimeSign === s
                                  ? s === '+'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-1.5 px-2">
                        <div className="inline-flex items-center gap-1">
                          {(['↗', '↘'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              disabled={readOnly}
                              onClick={() => updateSignRow(idx, { monotonicity: m })}
                              className={`w-7 h-7 rounded border font-bold text-xs transition-colors ${
                                row.monotonicity === m
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-1.5 px-2">
                        <select
                          disabled={readOnly}
                          value={row.extremumType || 'none'}
                          onChange={(e) =>
                            updateSignRow(idx, {
                              extremumType: e.target.value as CalculusSignRow['extremumType'],
                            })
                          }
                          className="h-7 px-2 rounded border border-slate-300 bg-white text-xs text-slate-700"
                        >
                          <option value="none">无极值</option>
                          <option value="极大值">左端极大值</option>
                          <option value="极小值">左端极小值</option>
                          <option value="端点">区间端点</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step 3: Tangent Equation */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800">3. 曲线在指定点处的切线方程</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">切点横坐标 x₀</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 2"
                  value={value?.tangentPointX || ''}
                  onChange={(e) => onChange({ ...value, tangentPointX: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] text-slate-500 block mb-1">切线方程</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="例如 y = 9x - 14"
                  value={value?.tangentEquation || ''}
                  onChange={(e) => onChange({ ...value, tangentEquation: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                />
              </label>
            </div>
          </div>

          {/* Step 4: Extrema & Closed Interval Bounds */}
          <div className="space-y-2 pt-2 border-t border-slate-100 mt-auto">
            <h4 className="text-xs font-semibold text-slate-800">
              4. 极值与闭区间{value?.closedInterval ? ` [${value.closedInterval[0]}, ${value.closedInterval[1]}] ` : ''}最值结论
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">极大值</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 4"
                  value={value?.localMax || ''}
                  onChange={(e) => onChange({ ...value, localMax: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">极小值</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 0"
                  value={value?.localMin || ''}
                  onChange={(e) => onChange({ ...value, localMin: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">区间最大值</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 4"
                  value={value?.intervalMax || ''}
                  onChange={(e) => onChange({ ...value, intervalMax: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">区间最小值</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 0"
                  value={value?.intervalMin || ''}
                  onChange={(e) => onChange({ ...value, intervalMin: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
