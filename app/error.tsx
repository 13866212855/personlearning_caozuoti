'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

export default function GlobalPageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('页面运行时异常:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-4 text-center">
        <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900">
            页面操作遇到异常，已自动保护作答环境
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            可点击下方「重新恢复页面」继续作答；若正在模拟考试中，系统已暂存的作答记录不会丢失。
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="h-9 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>重新恢复页面</span>
          </button>
          <Link
            href="/"
            className="h-9 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>返回首页</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
