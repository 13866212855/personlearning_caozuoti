'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Compass, Box, ArrowRight } from 'lucide-react';
import {
  evaluateMathExpr,
  isOrthogonalBasis,
  parseAxisDirection,
  type Vec3,
} from '@/lib/mathEval';
import type { SpaceVectorState } from '@/lib/types';

interface Props {
  value: SpaceVectorState;
  onChange: (next: SpaceVectorState) => void;
  readOnly?: boolean;
}

const SQRT_SYMBOLS = ['sqrt(2)', 'sqrt(3)', 'sqrt(5)', 'sqrt(6)', '/2', '/3', '-'];

export default function SpaceVectorSimulator({
  value,
  onChange,
  readOnly = false,
}: Props) {
  const [activeInputTarget, setActiveInputTarget] = useState<
    | { kind: 'point'; label: string; axis: 'x' | 'y' | 'z' }
    | { kind: 'vector'; label: string; axis: 'x' | 'y' | 'z' }
    | { kind: 'angle' }
    | null
  >(null);

  const vertices = useMemo(() => value?.vertices || [], [value?.vertices]);
  const edges = useMemo(() => value?.edges || [], [value?.edges]);
  const originOptions = useMemo(() => value?.originOptions || [], [value?.originOptions]);
  const axisOptions = useMemo(() => value?.axisOptions || [], [value?.axisOptions]);
  const axisMapping = useMemo(
    () => value?.axisMapping || { x: '', y: '', z: '' },
    [value?.axisMapping]
  );

  const pointLabels = useMemo(() => {
    if (Array.isArray(value?.targetPointLabels) && value.targetPointLabels.length > 0) {
      return value.targetPointLabels;
    }
    return Object.keys(value?.pointCoords || {});
  }, [value]);

  const vectorLabels = useMemo(() => {
    if (Array.isArray(value?.targetVectorLabels) && value.targetVectorLabels.length > 0) {
      return value.targetVectorLabels;
    }
    return Object.keys(value?.computedVectors || {});
  }, [value]);

  const vertexMap = useMemo(() => {
    const m = new Map<string, Vec3>();
    for (const v of vertices) {
      m.set(v.label, { x: v.x, y: v.y, z: v.z });
    }
    return m;
  }, [vertices]);

  const vertexById = useMemo(() => {
    const m = new Map<string, { id: string; label: string; x: number; y: number; z: number }>();
    for (const v of vertices) {
      m.set(v.id, v);
      m.set(v.label, v);
    }
    return m;
  }, [vertices]);

  // Orthogonality real-time check
  const frameCheck = useMemo(() => {
    const origin = vertexMap.get(String(value?.selectedOrigin || '').trim()) || null;
    const ux = parseAxisDirection(axisMapping.x || '', vertexMap);
    const uy = parseAxisDirection(axisMapping.y || '', vertexMap);
    const uz = parseAxisDirection(axisMapping.z || '', vertexMap);
    const ready = Boolean(origin && ux && uy && uz);
    const orthogonal = Boolean(origin && ux && uy && uz && isOrthogonalBasis(ux, uy, uz));
    return { origin, ux, uy, uz, ready, orthogonal };
  }, [vertexMap, value?.selectedOrigin, axisMapping]);

  // Compute 2D isometric projection fitted into 420x300 viewBox
  const projected = useMemo(() => {
    const rawPts = vertices.map((v) => ({
      v,
      px: v.y - v.x * 0.52,
      py: -(v.z - v.x * 0.34),
    }));
    if (rawPts.length === 0) {
      return {
        map: new Map<string, { sx: number; sy: number; label: string; x: number; y: number; z: number }>(),
        scale: 40,
      };
    }
    const xs = rawPts.map((p) => p.px);
    const ys = rawPts.map((p) => p.py);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const scale = Math.min(280 / spanX, 190 / spanY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const map = new Map<
      string,
      { sx: number; sy: number; label: string; x: number; y: number; z: number }
    >();
    for (const p of rawPts) {
      const item = {
        sx: 210 + (p.px - cx) * scale,
        sy: 155 + (p.py - cy) * scale,
        label: p.v.label,
        x: p.v.x,
        y: p.v.y,
        z: p.v.z,
      };
      map.set(p.v.id, item);
      map.set(p.v.label, item);
    }
    return { map, scale };
  }, [vertices]);

  // Axis ray visualization starting from selectedOrigin along parsed direction
  const axisRays = useMemo(() => {
    if (!frameCheck.origin) return [];
    const origProj = projected.map.get(value?.selectedOrigin || '');
    if (!origProj) return [];
    const defs: Array<{ key: 'x' | 'y' | 'z'; vec: Vec3 | null; color: string; label: string }> = [
      { key: 'x', vec: frameCheck.ux, color: '#dc2626', label: 'x' },
      { key: 'y', vec: frameCheck.uy, color: '#059669', label: 'y' },
      { key: 'z', vec: frameCheck.uz, color: '#2563eb', label: 'z' },
    ];
    return defs
      .filter((d): d is { key: 'x' | 'y' | 'z'; vec: Vec3; color: string; label: string } =>
        Boolean(d.vec)
      )
      .map((d) => {
        const len = Math.sqrt(d.vec.x ** 2 + d.vec.y ** 2 + d.vec.z ** 2) || 1;
        const dx = (d.vec.y / len - (d.vec.x / len) * 0.52) * projected.scale * 1.35;
        const dy = -((d.vec.z / len) - (d.vec.x / len) * 0.34) * projected.scale * 1.35;
        return {
          key: d.key,
          color: d.color,
          label: d.label,
          x1: origProj.sx,
          y1: origProj.sy,
          x2: origProj.sx + dx,
          y2: origProj.sy + dy,
        };
      });
  }, [frameCheck, projected, value?.selectedOrigin]);

  const updateOrigin = (origin: string) => {
    if (readOnly) return;
    onChange({ ...value, selectedOrigin: origin });
  };

  const updateAxis = (axis: 'x' | 'y' | 'z', val: string) => {
    if (readOnly) return;
    onChange({
      ...value,
      axisMapping: { ...axisMapping, [axis]: val },
    });
  };

  const updatePointCoord = (label: string, axis: 'x' | 'y' | 'z', val: string) => {
    if (readOnly) return;
    const prev = value?.pointCoords?.[label] || { x: '', y: '', z: '' };
    onChange({
      ...value,
      pointCoords: {
        ...(value?.pointCoords || {}),
        [label]: { ...prev, [axis]: val },
      },
    });
  };

  const updateVectorComp = (label: string, axis: 'x' | 'y' | 'z', val: string) => {
    if (readOnly) return;
    const prev = value?.computedVectors?.[label] || { x: '', y: '', z: '' };
    onChange({
      ...value,
      computedVectors: {
        ...(value?.computedVectors || {}),
        [label]: { ...prev, [axis]: val },
      },
    });
  };

  const insertSnippet = (snippet: string) => {
    if (readOnly || !activeInputTarget) return;
    if (activeInputTarget.kind === 'point') {
      const cur =
        value?.pointCoords?.[activeInputTarget.label]?.[activeInputTarget.axis] || '';
      updatePointCoord(activeInputTarget.label, activeInputTarget.axis, `${cur}${snippet}`);
    } else if (activeInputTarget.kind === 'vector') {
      const cur =
        value?.computedVectors?.[activeInputTarget.label]?.[activeInputTarget.axis] || '';
      updateVectorComp(activeInputTarget.label, activeInputTarget.axis, `${cur}${snippet}`);
    } else if (activeInputTarget.kind === 'angle') {
      onChange({ ...value, angleAnswer: `${value?.angleAnswer || ''}${snippet}` });
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
      {/* Top Status Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Box className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {value?.solidTitle || '空间向量与立体几何建系工作台'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {!value?.selectedOrigin ? (
            <span className="text-slate-500">请先选择原点 O 与三条正交坐标轴</span>
          ) : frameCheck.orthogonal ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              正交坐标系已建立（O={value.selectedOrigin}，x ⊥ y ⊥ z）
            </span>
          ) : frameCheck.ready ? (
            <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              所选三轴不满足两两垂直，请调整方向
            </span>
          ) : (
            <span className="text-amber-700 font-medium">请继续选齐 x、y、z 三轴方向</span>
          )}
        </div>
      </div>

      {/* Main 2-Zone Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Left Zone: 3D Wireframe Stage + Frame Picker */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-800">立体几何线框与坐标系预览</span>
            <span className="tabular-nums text-[11px] text-slate-500">
              {vertices.length} 顶点 · {edges.length} 棱
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            <svg viewBox="0 0 420 300" className="w-full h-56 select-none">
              <defs>
                <marker
                  id="sv-arrow-x"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L6,3 L0,6 Z" fill="#dc2626" />
                </marker>
                <marker
                  id="sv-arrow-y"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L6,3 L0,6 Z" fill="#059669" />
                </marker>
                <marker
                  id="sv-arrow-z"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L6,3 L0,6 Z" fill="#2563eb" />
                </marker>
              </defs>

              {/* Edges */}
              {edges.map((e, idx) => {
                const p1 = projected.map.get(e.from);
                const p2 = projected.map.get(e.to);
                if (!p1 || !p2) return null;
                return (
                  <line
                    key={`${e.from}-${e.to}-${idx}`}
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke="#334155"
                    strokeWidth={1.6}
                    strokeDasharray={e.dashed ? '5 4' : undefined}
                  />
                );
              })}

              {/* Coordinate Axis Rays */}
              {axisRays.map((ray) => (
                <g key={ray.key}>
                  <line
                    x1={ray.x1}
                    y1={ray.y1}
                    x2={ray.x2}
                    y2={ray.y2}
                    stroke={ray.color}
                    strokeWidth={2.4}
                    markerEnd={`url(#sv-arrow-${ray.key})`}
                  />
                  <text
                    x={ray.x2 + 8}
                    y={ray.y2 + 4}
                    fill={ray.color}
                    fontSize={12}
                    fontWeight="bold"
                  >
                    {ray.label}
                  </text>
                </g>
              ))}

              {/* Vertices */}
              {vertices.map((v) => {
                const p = projected.map.get(v.id) || projected.map.get(v.label);
                if (!p) return null;
                const isOrigin = value?.selectedOrigin === v.label;
                return (
                  <g
                    key={v.id}
                    onClick={() => !readOnly && originOptions.includes(v.label) && updateOrigin(v.label)}
                    className={!readOnly && originOptions.includes(v.label) ? 'cursor-pointer' : ''}
                  >
                    {isOrigin && (
                      <circle
                        cx={p.sx}
                        cy={p.sy}
                        r={8}
                        fill="rgba(79,70,229,0.16)"
                        stroke="#4f46e5"
                        strokeWidth={1.5}
                      />
                    )}
                    <circle
                      cx={p.sx}
                      cy={p.sy}
                      r={3.5}
                      fill={isOrigin ? '#4f46e5' : '#0f172a'}
                    />
                    <text
                      x={p.sx + 7}
                      y={p.sy - 6}
                      fontSize={11.5}
                      fontWeight={isOrigin ? '700' : '600'}
                      fill={isOrigin ? '#4f46e5' : '#0f172a'}
                    >
                      {v.label}
                      {isOrigin ? '(O)' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Step 1: Origin & Axes Selector */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Compass className="w-3.5 h-3.5 text-indigo-600" />
              <span>1. 建立空间直角坐标系 O-xyz</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500 block mb-1">原点 O</span>
                <select
                  disabled={readOnly}
                  value={value?.selectedOrigin || ''}
                  onChange={(e) => updateOrigin(e.target.value)}
                  className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="">请选择</option>
                  {originOptions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
              {(['x', 'y', 'z'] as const).map((ax) => (
                <label key={ax} className="block">
                  <span
                    className={`text-[11px] font-medium block mb-1 ${
                      ax === 'x' ? 'text-red-600' : ax === 'y' ? 'text-emerald-700' : 'text-blue-600'
                    }`}
                  >
                    {ax} 轴方向
                  </span>
                  <select
                    disabled={readOnly}
                    value={axisMapping[ax] || ''}
                    onChange={(e) => updateAxis(ax, e.target.value)}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">请选择</option>
                    {axisOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {vertexById.size > 0 && (
              <p className="text-[11px] text-slate-500 leading-relaxed">
                提示：也可直接点击立体图上的顶点设置原点 O，三轴向量需两两正交。
              </p>
            )}
          </div>
        </div>

        {/* Right Zone: Coordinates, Vectors, Angle/Distance */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
          {!readOnly && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="text-[11px] text-slate-500">
                快捷符号（先点选下方任意数值框再点击插入）：
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {SQRT_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    disabled={!activeInputTarget}
                    onClick={() => insertSnippet(sym)}
                    className="px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-[11px] font-mono text-slate-700 disabled:opacity-40 whitespace-nowrap"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Point Coordinates */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800">
              2. 写出关键点空间坐标 (x, y, z)
            </h4>
            {pointLabels.length === 0 ? (
              <p className="text-xs text-slate-400">本题无指定填报顶点坐标</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pointLabels.map((lbl) => {
                  const coord = value?.pointCoords?.[lbl] || { x: '', y: '', z: '' };
                  const allFilled = coord.x.trim() && coord.y.trim() && coord.z.trim();
                  const parsedOk =
                    allFilled &&
                    evaluateMathExpr(coord.x) !== null &&
                    evaluateMathExpr(coord.y) !== null &&
                    evaluateMathExpr(coord.z) !== null;
                  return (
                    <div
                      key={lbl}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70"
                    >
                      <span className="text-xs font-semibold text-slate-800 min-w-[2.2rem] font-mono">
                        {lbl} =
                      </span>
                      <span className="text-slate-400 font-mono text-xs">(</span>
                      {(['x', 'y', 'z'] as const).map((ax, i) => (
                        <div key={ax} className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            type="text"
                            disabled={readOnly}
                            placeholder={ax}
                            value={coord[ax] || ''}
                            onFocus={() => setActiveInputTarget({ kind: 'point', label: lbl, axis: ax })}
                            onChange={(e) => updatePointCoord(lbl, ax, e.target.value)}
                            className="w-full h-7 px-1.5 rounded border border-slate-300 bg-white text-center text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                          {i < 2 && <span className="text-slate-400 text-xs">,</span>}
                        </div>
                      ))}
                      <span className="text-slate-400 font-mono text-xs">)</span>
                      {allFilled && !parsedOk && (
                        <span className="text-[10px] text-amber-600 shrink-0">格式?</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Vectors & Normal Vectors */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800">
              3. 计算方向向量与平面法向量分量
            </h4>
            {vectorLabels.length === 0 ? (
              <p className="text-xs text-slate-400">本题无指定向量分量</p>
            ) : (
              <div className="space-y-2">
                {vectorLabels.map((lbl) => {
                  const vec = value?.computedVectors?.[lbl] || { x: '', y: '', z: '' };
                  return (
                    <div
                      key={lbl}
                      className="flex flex-wrap items-center gap-2 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70"
                    >
                      <span className="text-xs font-semibold text-indigo-900 min-w-[5rem] font-mono">
                        {lbl} =
                      </span>
                      <span className="text-slate-400 font-mono text-xs">(</span>
                      {(['x', 'y', 'z'] as const).map((ax, i) => (
                        <div key={ax} className="flex items-center gap-1 flex-1 min-w-[60px]">
                          <input
                            type="text"
                            disabled={readOnly}
                            placeholder={ax}
                            value={vec[ax] || ''}
                            onFocus={() => setActiveInputTarget({ kind: 'vector', label: lbl, axis: ax })}
                            onChange={(e) => updateVectorComp(lbl, ax, e.target.value)}
                            className="w-full h-7 px-2 rounded border border-slate-300 bg-white text-center text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                          {i < 2 && <span className="text-slate-400 text-xs">,</span>}
                        </div>
                      ))}
                      <span className="text-slate-400 font-mono text-xs">)</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 4: Final Angle / Distance Result */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 mt-auto">
            <label className="block">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 mb-1.5">
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
                4. {value?.angleLabel || '最终空间角正弦/余弦值或空间距离'}
              </span>
              <input
                type="text"
                disabled={readOnly}
                placeholder="例如 sqrt(6)/3 或 2/3（支持分数、sqrt(...) 或 √）"
                value={value?.angleAnswer || ''}
                onFocus={() => setActiveInputTarget({ kind: 'angle' })}
                onChange={(e) => !readOnly && onChange({ ...value, angleAnswer: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
