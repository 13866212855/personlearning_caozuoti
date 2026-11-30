'use client';

import { useCallback, useMemo, useState } from 'react';
import { Crosshair, Plus, Trash2, Orbit } from 'lucide-react';
import { evaluateMathExpr } from '@/lib/mathEval';
import type { ConicLabState } from '@/lib/types';

interface Props {
  value: ConicLabState;
  onChange: (next: ConicLabState) => void;
  readOnly?: boolean;
}

const POINT_PRESET_LABELS = ['F', 'F1', 'F2', 'A', 'B', 'O', 'P'];

const CURVE_NAMES: Record<ConicLabState['curveType'], string> = {
  ellipse: '椭圆',
  hyperbola: '双曲线',
  parabola: '抛物线',
  circle: '圆',
};

export default function ConicLabSimulator({
  value,
  onChange,
  readOnly = false,
}: Props) {
  const xMin = value?.xMin ?? -5;
  const xMax = value?.xMax ?? 5;
  const yMin = value?.yMin ?? -4;
  const yMax = value?.yMax ?? 4;
  const markedPoints = useMemo(() => value?.markedPoints || [], [value?.markedPoints]);

  const [selectedLabel, setSelectedLabel] = useState<string>('F1');
  const [manualX, setManualX] = useState('0');
  const [manualY, setManualY] = useState('0');

  const W = 420;
  const H = 310;
  const PAD = 30;

  const toSvgX = useCallback(
    (x: number) => PAD + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * (W - 2 * PAD),
    [xMin, xMax]
  );
  const toSvgY = useCallback(
    (y: number) => H - PAD - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * (H - 2 * PAD),
    [yMin, yMax]
  );

  const fromSvg = (sx: number, sy: number) => {
    const rawX = xMin + ((sx - PAD) / (W - 2 * PAD)) * (xMax - xMin);
    const rawY = yMin + ((H - PAD - sy) / (H - 2 * PAD)) * (yMax - yMin);
    return {
      x: Math.round(rawX * 2) / 2,
      y: Math.round(rawY * 2) / 2,
    };
  };

  // Generate curve preview path from user parameters
  const curvePreview = useMemo(() => {
    const a = evaluateMathExpr(value?.paramA || '');
    const b = evaluateMathExpr(value?.paramB || '');
    const eqNorm = (value?.standardEquation || '').replace(/\s+/g, '');
    const paths: string[] = [];

    if (value?.curveType === 'ellipse' && a && a > 0 && b && b > 0) {
      const yMajor = eqNorm.includes('y^2/' + String(a * a)) || eqNorm.startsWith('y^2');
      const rx = yMajor ? b : a;
      const ry = yMajor ? a : b;
      const pts: string[] = [];
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * Math.PI * 2;
        pts.push(`${i === 0 ? 'M' : 'L'}${toSvgX(rx * Math.cos(t)).toFixed(1)},${toSvgY(ry * Math.sin(t)).toFixed(1)}`);
      }
      paths.push(pts.join(' ') + ' Z');
    } else if (value?.curveType === 'circle' && a && a > 0) {
      const pts: string[] = [];
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * Math.PI * 2;
        pts.push(`${i === 0 ? 'M' : 'L'}${toSvgX(a * Math.cos(t)).toFixed(1)},${toSvgY(a * Math.sin(t)).toFixed(1)}`);
      }
      paths.push(pts.join(' ') + ' Z');
    } else if (value?.curveType === 'parabola' && a && a > 0) {
      const pts: string[] = [];
      for (let i = 0; i <= 80; i++) {
        const y = yMin + (i / 80) * (yMax - yMin);
        const x = (y * y) / (2 * a);
        if (x >= xMin - 1 && x <= xMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'}${toSvgX(x).toFixed(1)},${toSvgY(y).toFixed(1)}`);
        }
      }
      if (pts.length > 1) paths.push(pts.join(' '));
    } else if (value?.curveType === 'hyperbola' && a && a > 0 && b && b > 0) {
      const buildBranch = (sign: number) => {
        const pts: string[] = [];
        for (let i = -40; i <= 40; i++) {
          const t = i * 0.05;
          const x = sign * a * Math.cosh(t);
          const y = b * Math.sinh(t);
          if (x >= xMin - 1 && x <= xMax + 1 && y >= yMin - 1 && y <= yMax + 1) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'}${toSvgX(x).toFixed(1)},${toSvgY(y).toFixed(1)}`);
          }
        }
        return pts.length > 1 ? pts.join(' ') : '';
      };
      const leftB = buildBranch(-1);
      const rightB = buildBranch(1);
      if (leftB) paths.push(leftB);
      if (rightB) paths.push(rightB);
    }

    return paths;
  }, [
    value?.curveType,
    value?.paramA,
    value?.paramB,
    value?.standardEquation,
    xMin,
    xMax,
    yMin,
    yMax,
    toSvgX,
    toSvgY,
  ]);

  const directrixX = useMemo(() => {
    const raw = (value?.directrixValue || '').replace(/\s+/g, '');
    if (!raw.startsWith('x=')) return null;
    return evaluateMathExpr(raw.slice(2));
  }, [value?.directrixValue]);

  const asymptoteK = useMemo(() => {
    return evaluateMathExpr(value?.asymptoteSlope || '');
  }, [value?.asymptoteSlope]);

  const upsertPoint = (x: number, y: number, label: string) => {
    if (readOnly) return;
    const existingIdx = markedPoints.findIndex(
      (p) => Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05
    );
    if (existingIdx >= 0) {
      onChange({
        ...value,
        markedPoints: markedPoints.filter((_, i) => i !== existingIdx),
      });
      return;
    }
    const cleanLabel = label.trim() || `P${markedPoints.length + 1}`;
    onChange({
      ...value,
      markedPoints: [...markedPoints, { label: cleanLabel, x, y }],
    });
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const sy = ((e.clientY - rect.top) / rect.height) * H;
    const pt = fromSvg(sx, sy);
    if (pt.x < xMin || pt.x > xMax || pt.y < yMin || pt.y > yMax) return;
    upsertPoint(pt.x, pt.y, selectedLabel);
  };

  const xTicks = useMemo(() => {
    const arr: number[] = [];
    for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) arr.push(x);
    return arr;
  }, [xMin, xMax]);

  const yTicks = useMemo(() => {
    const arr: number[] = [];
    for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) arr.push(y);
    return arr;
  }, [yMin, yMax]);

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Orbit className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {value?.problemTitle || '圆锥曲线交互实验台'}
          </span>
        </div>
        <span className="text-xs text-slate-500">
          曲线类型：{CURVE_NAMES[value?.curveType || 'ellipse']} · 已标点 {markedPoints.length} 个
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Left: Interactive Coordinate Grid */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-indigo-600" />
              点击网格标点（支持 0.5 格对齐，再次点击取消）
            </span>
            {!readOnly && (
              <div className="flex items-center gap-1">
                {POINT_PRESET_LABELS.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setSelectedLabel(lbl)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                      selectedLabel === lbl
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              onClick={handleSvgClick}
              className={`w-full h-64 select-none ${!readOnly ? 'cursor-crosshair' : ''}`}
            >
              {/* Grid lines */}
              {xTicks.map((tx) => (
                <g key={`vx-${tx}`}>
                  <line
                    x1={toSvgX(tx)}
                    y1={PAD}
                    x2={toSvgX(tx)}
                    y2={H - PAD}
                    stroke={tx === 0 ? '#64748b' : '#e2e8f0'}
                    strokeWidth={tx === 0 ? 1.5 : 1}
                  />
                  {tx !== 0 && (
                    <text
                      x={toSvgX(tx)}
                      y={toSvgY(0) + 12}
                      textAnchor="middle"
                      fontSize={9.5}
                      fill="#64748b"
                    >
                      {tx}
                    </text>
                  )}
                </g>
              ))}
              {yTicks.map((ty) => (
                <g key={`hy-${ty}`}>
                  <line
                    x1={PAD}
                    y1={toSvgY(ty)}
                    x2={W - PAD}
                    y2={toSvgY(ty)}
                    stroke={ty === 0 ? '#64748b' : '#e2e8f0'}
                    strokeWidth={ty === 0 ? 1.5 : 1}
                  />
                  {ty !== 0 && (
                    <text
                      x={toSvgX(0) - 8}
                      y={toSvgY(ty) + 3}
                      textAnchor="end"
                      fontSize={9.5}
                      fill="#64748b"
                    >
                      {ty}
                    </text>
                  )}
                </g>
              ))}

              {/* Origin O */}
              <text x={toSvgX(0) - 10} y={toSvgY(0) + 12} fontSize={10} fill="#475569">
                O
              </text>

              {/* Directrix preview */}
              {value?.showDirectrix && directrixX !== null && (
                <line
                  x1={toSvgX(directrixX)}
                  y1={PAD}
                  x2={toSvgX(directrixX)}
                  y2={H - PAD}
                  stroke="#d97706"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                />
              )}

              {/* Asymptotes preview */}
              {value?.showAsymptotes && asymptoteK !== null && asymptoteK > 0 && (
                <>
                  <line
                    x1={toSvgX(xMin)}
                    y1={toSvgY(asymptoteK * xMin)}
                    x2={toSvgX(xMax)}
                    y2={toSvgY(asymptoteK * xMax)}
                    stroke="#94a3b8"
                    strokeWidth={1.3}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={toSvgX(xMin)}
                    y1={toSvgY(-asymptoteK * xMin)}
                    x2={toSvgX(xMax)}
                    y2={toSvgY(-asymptoteK * xMax)}
                    stroke="#94a3b8"
                    strokeWidth={1.3}
                    strokeDasharray="4 4"
                  />
                </>
              )}

              {/* Live curve preview from parameters */}
              {curvePreview.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth={2.1}
                />
              ))}

              {/* Marked points */}
              {markedPoints.map((pt, idx) => (
                <g key={`${pt.label}-${idx}`}>
                  <circle
                    cx={toSvgX(pt.x)}
                    cy={toSvgY(pt.y)}
                    r={4.5}
                    fill="#dc2626"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                  <text
                    x={toSvgX(pt.x) + 6}
                    y={toSvgY(pt.y) - 6}
                    fontSize={10.5}
                    fontWeight="600"
                    fill="#b91c1c"
                  >
                    {pt.label}({pt.x},{pt.y})
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Manual point entry + marked point list */}
          {!readOnly && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500">精确标点：</span>
              <input
                type="text"
                value={manualX}
                onChange={(e) => setManualX(e.target.value)}
                placeholder="x"
                className="w-14 h-7 px-2 rounded border border-slate-300 bg-white font-mono text-xs tabular-nums"
              />
              <input
                type="text"
                value={manualY}
                onChange={(e) => setManualY(e.target.value)}
                placeholder="y"
                className="w-14 h-7 px-2 rounded border border-slate-300 bg-white font-mono text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  const nx = evaluateMathExpr(manualX);
                  const ny = evaluateMathExpr(manualY);
                  if (nx !== null && ny !== null) upsertPoint(nx, ny, selectedLabel);
                }}
                className="h-7 px-2.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                加入标点
              </button>
            </div>
          )}

          {markedPoints.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {markedPoints.map((pt, idx) => (
                <div
                  key={`${pt.label}-${pt.x}-${pt.y}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-mono tabular-nums text-slate-700"
                >
                  <span>
                    {pt.label}({pt.x}, {pt.y})
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          markedPoints: markedPoints.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Parameters, Equation, Discriminant & Chord */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800">
              1. 曲线核心几何量（支持 sqrt(...) 或分数输入）
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">
                  {value?.curveType === 'parabola'
                    ? '焦准距 p'
                    : value?.curveType === 'circle'
                      ? '半径 r'
                      : '实/长半轴 a'}
                </span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 2"
                  value={value?.paramA || ''}
                  onChange={(e) => onChange({ ...value, paramA: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>

              {value?.curveType !== 'parabola' && value?.curveType !== 'circle' && (
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">虚/短半轴 b</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 sqrt(3)"
                    value={value?.paramB || ''}
                    onChange={(e) => onChange({ ...value, paramB: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </label>
              )}

              {value?.curveType !== 'circle' && (
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">半焦距 c</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 1"
                    value={value?.paramC || ''}
                    onChange={(e) => onChange({ ...value, paramC: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">离心率 e</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 1/2"
                  value={value?.eccentricity || ''}
                  onChange={(e) => onChange({ ...value, eccentricity: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>

              {value?.showDirectrix && (
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">准线方程</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 x = -1"
                    value={value?.directrixValue || ''}
                    onChange={(e) => onChange({ ...value, directrixValue: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </label>
              )}

              {value?.showAsymptotes && (
                <label className="block">
                  <span className="text-[11px] text-slate-500 block mb-1">渐近线斜率 |k|</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="如 sqrt(3)/2"
                    value={value?.asymptoteSlope || ''}
                    onChange={(e) => onChange({ ...value, asymptoteSlope: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <label className="block">
              <span className="text-xs font-semibold text-slate-800 block mb-1">
                2. 曲线标准方程
              </span>
              <input
                type="text"
                disabled={readOnly}
                placeholder="例如 x^2/4 + y^2/3 = 1 或 y^2 = 4x"
                value={value?.standardEquation || ''}
                onChange={(e) => onChange({ ...value, standardEquation: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 mt-auto">
            <h4 className="text-xs font-semibold text-slate-800">
              3. 直线与曲线联立求解（韦达定理 / 弦长公式）
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">联立判别式 Δ</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 288 或 >0"
                  value={value?.discriminantDelta || ''}
                  onChange={(e) => onChange({ ...value, discriminantDelta: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">交点弦长 |AB|</span>
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="如 24/7 或 8"
                  value={value?.chordLength || ''}
                  onChange={(e) => onChange({ ...value, chordLength: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
