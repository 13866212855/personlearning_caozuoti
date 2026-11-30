'use client';

import { useMemo } from 'react';
import { ListOrdered, Sigma } from 'lucide-react';
import { evaluateMathExpr } from '@/lib/mathEval';
import type { SequenceLabState } from '@/lib/types';

interface Props {
  value: SequenceLabState;
  onChange: (next: SequenceLabState) => void;
  readOnly?: boolean;
}

const METHOD_OPTIONS: Array<Exclude<SequenceLabState['methodChoice'], ''>> = [
  '等差等比公式法',
  '累加法',
  '累乘法',
  '构造等比数列法',
  'S_n与a_n关系法',
];

const SUM_OPTIONS: Array<Exclude<SequenceLabState['sumStrategy'], ''>> = [
  '公式直接求和',
  '错位相减法',
  '裂项相消法',
  '分组求和法',
  '倒序相加法',
];

export default function SequenceLabSimulator({
  value,
  onChange,
  readOnly = false,
}: Props) {
  const firstTerms: [string, string, string, string] = useMemo(
    () => value?.firstTerms || ['', '', '', ''],
    [value]
  );

  // Live numerical evaluation of student's firstTerms, generalTermExpr, and sumExpr
  const previewCheck = useMemo(() => {
    const numTerms = firstTerms.map((t) => evaluateMathExpr(t));
    const diffs = [0, 1, 2].map((i) => {
      const a = numTerms[i];
      const b = numTerms[i + 1];
      return a !== null && b !== null ? Number((b - a).toFixed(4)) : null;
    });
    const ratios = [0, 1, 2].map((i) => {
      const a = numTerms[i];
      const b = numTerms[i + 1];
      return a !== null && b !== null && Math.abs(a) > 1e-9
        ? Number((b / a).toFixed(4))
        : null;
    });

    const genSamples = [1, 2, 3, 4].map((n) => ({
      n,
      val: value?.generalTermExpr?.trim()
        ? evaluateMathExpr(value.generalTermExpr, { n })
        : null,
    }));

    const sumSamples = [1, 2, 3].map((n) => ({
      n,
      val: value?.sumExpr?.trim() ? evaluateMathExpr(value.sumExpr, { n }) : null,
    }));

    return { numTerms, diffs, ratios, genSamples, sumSamples };
  }, [firstTerms, value]);

  const updateTerm = (idx: number, raw: string) => {
    if (readOnly) return;
    const next: [string, string, string, string] = [...firstTerms] as [
      string,
      string,
      string,
      string,
    ];
    next[idx] = raw;
    onChange({ ...value, firstTerms: next });
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-y-auto p-3 gap-3">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ListOrdered className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {value?.problemTitle || '数列递推与求和推演台'}
          </span>
        </div>
        <span className="text-xs font-mono text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
          {value?.givenRecurrence || '已知递推关系'}
        </span>
      </div>

      {/* Step 1: First 4 Terms & Difference/Ratio Check */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-800">
            1. 递推前 4 项试算（自动计算相邻差与比值以辅助识别规律）
          </h4>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[0, 1, 2, 3].map((idx) => (
            <label
              key={idx}
              className="block p-2 rounded-lg border border-slate-200 bg-slate-50/70"
            >
              <span className="text-[11px] font-mono text-slate-500 block mb-1">
                a_{idx + 1}
              </span>
              <input
                type="text"
                disabled={readOnly}
                placeholder="输入数值或分数"
                value={firstTerms[idx] || ''}
                onChange={(e) => updateTerm(idx, e.target.value)}
                className="w-full h-8 px-2 rounded border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono tabular-nums text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
          <div>
            相邻差 (a_&#123;n+1&#125; - a_n)：
            {previewCheck.diffs.map((d, i) => (
              <span key={i} className="ml-2 text-slate-800">
                d{i + 1}={d ?? '—'}
              </span>
            ))}
          </div>
          <div>
            相邻比 (a_&#123;n+1&#125; / a_n)：
            {previewCheck.ratios.map((r, i) => (
              <span key={i} className="ml-2 text-slate-800">
                q{i + 1}={r ?? '—'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2 & 3: Method Choice + General Term */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
          <h4 className="text-xs font-semibold text-slate-800">
            2. 选择通项推导方法与辅助构造式
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {METHOD_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                disabled={readOnly}
                onClick={() => onChange({ ...value, methodChoice: m })}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                  value?.methodChoice === m
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <label className="block pt-1">
            <span className="text-[11px] text-slate-500 block mb-1">
              辅助构造或公差/公比关键关系式
            </span>
            <input
              type="text"
              disabled={readOnly}
              placeholder="例如 a_{n+1}+1 = 2(a_n+1) 或 公差 d=2"
              value={value?.auxiliaryTransform || ''}
              onChange={(e) =>
                onChange({ ...value, auxiliaryTransform: e.target.value })
              }
              className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </label>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
          <h4 className="text-xs font-semibold text-slate-800">
            3. 写出通项公式 a_n（用小写字母 n 作为自变量）
          </h4>
          <input
            type="text"
            disabled={readOnly}
            placeholder="例如 2^n - 1 或 2n + 1"
            value={value?.generalTermExpr || ''}
            onChange={(e) =>
              onChange({ ...value, generalTermExpr: e.target.value })
            }
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
          />
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-3">
            <span>公式代回检验：</span>
            {previewCheck.genSamples.map((s) => (
              <span key={s.n} className="text-slate-800">
                n={s.n}:{' '}
                {s.val !== null ? Number(s.val.toFixed(3)) : '—'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Step 4: Sum Strategy & S_n Expression */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Sigma className="w-3.5 h-3.5 text-indigo-600" />
          <span>4. 选择前 n 项和策略并写出 S_n 表达式</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUM_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={readOnly}
              onClick={() => onChange({ ...value, sumStrategy: s })}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                value?.sumStrategy === s
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
          <div className="lg:col-span-7">
            <input
              type="text"
              disabled={readOnly}
              placeholder="输入前 n 项和 S_n 表达式，例如 2^(n+1) - n - 2"
              value={value?.sumExpr || ''}
              onChange={(e) => onChange({ ...value, sumExpr: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-3">
            <span>部分和验算：</span>
            {previewCheck.sumSamples.map((s) => (
              <span key={s.n} className="text-slate-800">
                S_{s.n}={s.val !== null ? Number(s.val.toFixed(3)) : '—'}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
