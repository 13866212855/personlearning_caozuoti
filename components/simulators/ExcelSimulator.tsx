'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownZA,
  ArrowUpAZ,
  BarChart3,
  Bold,
  ChevronDown,
  Filter,
  Grid3X3,
  Merge,
  Sigma,
  Trash2,
  X,
} from 'lucide-react';
import {
  colToIndex,
  evaluateExcelSheet,
  expandRange,
  formatExcelDisplay,
  indexToCol,
  parseCellRef,
} from '@/lib/excelFormula';
import type { ExcelCell, ExcelChart, ExcelState } from '@/lib/types';

interface ExcelSimulatorProps {
  value: ExcelState;
  onChange: (next: ExcelState) => void;
  readOnly?: boolean;
}

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
const ROWS = Array.from({ length: 14 }, (_, i) => i + 1);

type AutoSumFn = 'SUM' | 'AVERAGE' | 'MAX' | 'MIN' | 'COUNT';

const AUTO_SUM_ITEMS: Array<{ fn: AutoSumFn; label: string }> = [
  { fn: 'SUM', label: '求和 (SUM)' },
  { fn: 'AVERAGE', label: '平均值 (AVERAGE)' },
  { fn: 'MAX', label: '最大值 (MAX)' },
  { fn: 'MIN', label: '最小值 (MIN)' },
  { fn: 'COUNT', label: '计数 (COUNT)' },
];

/**
 * Shift relative row and column references inside an Excel formula (preserving `$` anchors).
 */
function shiftFormulaRefs(
  formula: string,
  rowDelta: number,
  colDelta: number
): string {
  if (!formula.trim().startsWith('=')) return formula;
  return formula.replace(
    /(\$?)([A-Za-z]+)(\$?)(\d+)/g,
    (full, colAbs: string, colStr: string, rowAbs: string, rowStr: string) => {
      const colIdx = colToIndex(colStr);
      const rowNum = parseInt(rowStr, 10);
      if (!Number.isFinite(colIdx) || !Number.isFinite(rowNum)) return full;
      const nextColIdx = colAbs ? colIdx : Math.max(0, Math.min(COLS.length - 1, colIdx + colDelta));
      const nextRowNum = rowAbs ? rowNum : Math.max(1, Math.min(ROWS.length, rowNum + rowDelta));
      return `${colAbs}${indexToCol(nextColIdx)}${rowAbs}${nextRowNum}`;
    }
  );
}

function normalizeRangeRect(rangeStr: string): {
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
} | null {
  const cleaned = rangeStr.trim().replace(/\$/g, '');
  if (!cleaned) return null;
  if (!cleaned.includes(':')) {
    const p = parseCellRef(cleaned);
    if (!p) return null;
    return { minCol: p.col, maxCol: p.col, minRow: p.row, maxRow: p.row };
  }
  const [s, e] = cleaned.split(':');
  const sp = parseCellRef(s);
  const ep = parseCellRef(e);
  if (!sp || !ep) return null;
  return {
    minCol: Math.min(sp.col, ep.col),
    maxCol: Math.max(sp.col, ep.col),
    minRow: Math.min(sp.row, ep.row),
    maxRow: Math.max(sp.row, ep.row),
  };
}

export default function ExcelSimulator({
  value,
  onChange,
  readOnly = false,
}: ExcelSimulatorProps) {
  const cells = useMemo(() => value.cells || {}, [value.cells]);
  const merges = useMemo(() => value.merges || [], [value.merges]);
  const charts = useMemo(() => value.charts || [], [value.charts]);

  const [anchorRef, setAnchorRef] = useState<string>('A1');
  const [rangeText, setRangeText] = useState<string>('A1');
  const [isDragging, setIsDragging] = useState(false);

  // Fill handle drag state
  const [isFillDragging, setIsFillDragging] = useState(false);
  const [fillTargetRef, setFillTargetRef] = useState<string | null>(null);

  // Quick AutoSum dropdown
  const [showSumMenu, setShowSumMenu] = useState(false);
  const sumMenuRef = useRef<HTMLDivElement | null>(null);

  // Chart & Filter modals
  const [showChartModal, setShowChartModal] = useState(false);
  const [chartType, setChartType] = useState<'column' | 'line' | 'pie'>('column');
  const [chartTitle, setChartTitle] = useState('数据统计图');
  const [chartLabelRange, setChartLabelRange] = useState('A2:A5');
  const [chartDataRange, setChartDataRange] = useState('C2:C5');

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterKeyword, setFilterKeyword] = useState(
    value.filterInfo?.keyword || ''
  );

  // Track original value on focus for Escape cancel
  const editSnapshotRef = useRef<{ ref: string; formula: string; value: string } | null>(null);
  const cellInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!showSumMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (sumMenuRef.current && !sumMenuRef.current.contains(e.target as Node)) {
        setShowSumMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showSumMenu]);

  const computed = useMemo(() => evaluateExcelSheet(cells), [cells]);

  const activeCell = cells[anchorRef] || { value: '' };
  const formulaBarVal = activeCell.formula || activeCell.value || '';

  const selectedRefs = useMemo(() => expandRange(rangeText), [rangeText]);
  const selectionRect = useMemo(() => normalizeRangeRect(rangeText), [rangeText]);

  const fillHandleTargetCorner = useMemo(() => {
    if (!selectionRect) return anchorRef;
    return `${indexToCol(selectionRect.maxCol)}${selectionRect.maxRow}`;
  }, [selectionRect, anchorRef]);

  // Live Excel Status Bar stats for current selection
  const selectionStats = useMemo(() => {
    const nums: number[] = [];
    let nonEmptyCount = 0;
    for (const ref of selectedRefs) {
      const raw = computed[ref] ?? cells[ref]?.value ?? '';
      if (raw !== '') nonEmptyCount++;
      const cleaned = String(raw).replace(/[¥￥,%]/g, '').trim();
      if (cleaned !== '') {
        const n = Number(cleaned);
        if (Number.isFinite(n)) nums.push(n);
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = nums.length > 0 ? sum / nums.length : 0;
    return {
      cellCount: selectedRefs.length,
      nonEmptyCount,
      numericCount: nums.length,
      sum: Math.round(sum * 10000) / 10000,
      avg: Math.round(avg * 100) / 100,
    };
  }, [selectedRefs, computed, cells]);

  const focusCell = useCallback((ref: string) => {
    setAnchorRef(ref);
    setRangeText(ref);
    requestAnimationFrame(() => {
      cellInputRefs.current[ref]?.focus();
    });
  }, []);

  const updateCellRaw = useCallback(
    (ref: string, rawInput: string) => {
      if (readOnly) return;
      const prev = cells[ref] || { value: '' };
      const isFormula = rawInput.trim().startsWith('=');
      const nextCells: Record<string, ExcelCell> = {
        ...cells,
        [ref]: {
          ...prev,
          formula: isFormula ? rawInput.trim() : '',
          value: isFormula ? '' : rawInput,
        },
      };
      const nextComputed = evaluateExcelSheet(nextCells);
      if (isFormula) {
        nextCells[ref].value = nextComputed[ref] || '';
      }
      onChange({ ...value, cells: nextCells });
    },
    [readOnly, cells, onChange, value]
  );

  const applyStyleToSelection = (patch: Partial<ExcelCell>) => {
    if (readOnly) return;
    const nextCells = { ...cells };
    for (const ref of selectedRefs) {
      const prev = nextCells[ref] || { value: '' };
      nextCells[ref] = { ...prev, ...patch };
    }
    onChange({ ...value, cells: nextCells });
  };

  const handleToggleMerge = () => {
    if (readOnly || !rangeText.includes(':')) return;
    const norm = rangeText.toUpperCase();
    const exists = merges.includes(norm);
    const nextMerges = exists
      ? merges.filter((m) => m !== norm)
      : [...merges, norm];
    if (!exists && selectionRect) {
      const originRef = `${indexToCol(selectionRect.minCol)}${selectionRect.minRow}`;
      const prevOrigin = cells[originRef] || { value: '' };
      onChange({
        ...value,
        merges: nextMerges,
        cells: {
          ...cells,
          [originRef]: {
            ...prevOrigin,
            align: prevOrigin.align || 'center',
          },
        },
      });
      return;
    }
    onChange({ ...value, merges: nextMerges });
  };

  // Detect contiguous numeric block left or above anchorRef for AutoSum
  const inferAutoSumRange = useCallback(
    (ref: string): string => {
      const pos = parseCellRef(ref);
      if (!pos) return 'B2:C2';
      const isNumAt = (cIdx: number, rNum: number) => {
        const key = `${indexToCol(cIdx)}${rNum}`;
        const raw = computed[key] ?? cells[key]?.value ?? '';
        const cleaned = String(raw).replace(/[¥￥,%]/g, '').trim();
        return cleaned !== '' && Number.isFinite(Number(cleaned));
      };

      // Check vertical block directly above
      let topRow = pos.row - 1;
      while (topRow >= 1 && isNumAt(pos.col, topRow)) {
        topRow--;
      }
      const aboveStart = topRow + 1;
      if (aboveStart <= pos.row - 1) {
        const colL = indexToCol(pos.col);
        return aboveStart === pos.row - 1
          ? `${colL}${aboveStart}:${colL}${pos.row - 1}`
          : `${colL}${aboveStart}:${colL}${pos.row - 1}`;
      }

      // Otherwise check horizontal block directly to the left
      let leftCol = pos.col - 1;
      while (leftCol >= 0 && isNumAt(leftCol, pos.row)) {
        leftCol--;
      }
      const leftStart = leftCol + 1;
      if (leftStart <= pos.col - 1) {
        return `${indexToCol(leftStart)}${pos.row}:${indexToCol(pos.col - 1)}${pos.row}`;
      }

      // Fallback adjacent row range
      return `B${pos.row}:C${pos.row}`;
    },
    [cells, computed]
  );

  const handleInsertAutoSum = (fn: AutoSumFn) => {
    if (readOnly) return;
    setShowSumMenu(false);
    // If user selected multiple cells along a row/column, fill each or fill end;
    // Standard Excel behavior on single active cell: infer range & insert =FN(range)
    const inferredRange = inferAutoSumRange(anchorRef);
    updateCellRaw(anchorRef, `=${fn}(${inferredRange})`);
    focusCell(anchorRef);
  };

  // Apply Fill Handle from source cell(s) down/right to targetRow/targetCol
  const performFillTo = useCallback(
    (targetRef: string) => {
      if (readOnly || !selectionRect) return;
      const targetPos = parseCellRef(targetRef);
      if (!targetPos) return;

      const { minCol, maxCol, minRow, maxRow } = selectionRect;
      const nextCells = { ...cells };
      let changed = false;

      if (targetPos.row > maxRow) {
        for (let r = maxRow + 1; r <= targetPos.row; r++) {
          for (let c = minCol; c <= maxCol; c++) {
            const srcRow = minRow + ((r - minRow) % (maxRow - minRow + 1));
            const srcRef = `${indexToCol(c)}${srcRow}`;
            const dstRef = `${indexToCol(c)}${r}`;
            const srcCell = cells[srcRef];
            if (!srcCell) continue;
            const rowDelta = r - srcRow;
            if (srcCell.formula && srcCell.formula.trim().startsWith('=')) {
              nextCells[dstRef] = {
                ...srcCell,
                formula: shiftFormulaRefs(srcCell.formula, rowDelta, 0),
                value: '',
              };
            } else {
              nextCells[dstRef] = { ...srcCell };
            }
            changed = true;
          }
        }
        if (changed) {
          const nextComputed = evaluateExcelSheet(nextCells);
          for (const k of Object.keys(nextCells)) {
            if (nextCells[k].formula?.trim().startsWith('=')) {
              nextCells[k].value = nextComputed[k] || '';
            }
          }
          onChange({ ...value, cells: nextCells });
          setRangeText(
            `${indexToCol(minCol)}${minRow}:${indexToCol(maxCol)}${targetPos.row}`
          );
        }
      } else if (targetPos.col > maxCol) {
        for (let c = maxCol + 1; c <= targetPos.col; c++) {
          for (let r = minRow; r <= maxRow; r++) {
            const srcCol = minCol + ((c - minCol) % (maxCol - minCol + 1));
            const srcRef = `${indexToCol(srcCol)}${r}`;
            const dstRef = `${indexToCol(c)}${r}`;
            const srcCell = cells[srcRef];
            if (!srcCell) continue;
            const colDelta = c - srcCol;
            if (srcCell.formula && srcCell.formula.trim().startsWith('=')) {
              nextCells[dstRef] = {
                ...srcCell,
                formula: shiftFormulaRefs(srcCell.formula, 0, colDelta),
                value: '',
              };
            } else {
              nextCells[dstRef] = { ...srcCell };
            }
            changed = true;
          }
        }
        if (changed) {
          const nextComputed = evaluateExcelSheet(nextCells);
          for (const k of Object.keys(nextCells)) {
            if (nextCells[k].formula?.trim().startsWith('=')) {
              nextCells[k].value = nextComputed[k] || '';
            }
          }
          onChange({ ...value, cells: nextCells });
          setRangeText(
            `${indexToCol(minCol)}${minRow}:${indexToCol(targetPos.col)}${maxRow}`
          );
        }
      }
    },
    [readOnly, selectionRect, cells, onChange, value]
  );

  // Excel Fill Handle Double-Click: auto-fill down alongside adjacent populated rows
  const handleFillHandleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (readOnly || !selectionRect) return;
    const { minCol, maxRow } = selectionRect;
    // Look at left neighbor column (or right neighbor if col A) to find last contiguous non-empty row
    const guideCol = minCol > 0 ? minCol - 1 : minCol + 1;
    let lastRow = maxRow;
    for (let r = maxRow + 1; r <= ROWS.length; r++) {
      const neighborVal = cells[`${indexToCol(guideCol)}${r}`]?.value ?? '';
      const aVal = cells[`A${r}`]?.value ?? '';
      if (
        neighborVal === '' ||
        aVal.includes('最高') ||
        aVal.includes('平均') ||
        aVal.includes('合计') ||
        aVal.includes('总计')
      ) {
        break;
      }
      lastRow = r;
    }
    if (lastRow > maxRow) {
      performFillTo(`${indexToCol(minCol)}${lastRow}`);
    }
  };

  const handleSort = (order: 'asc' | 'desc') => {
    if (readOnly) return;
    const parsed = parseCellRef(anchorRef);
    if (!parsed) return;
    const colLetter = indexToCol(parsed.col);

    const rowIndicesWithData = ROWS.filter((r) => {
      if (r === 1) return false;
      return COLS.some((c) => {
        const val = cells[`${c}${r}`]?.value;
        return val !== undefined && val !== '';
      });
    });

    const row2HasNum = COLS.some((c) => {
      const v = computed[`${c}2`] || cells[`${c}2`]?.value || '';
      return v !== '' && Number.isFinite(Number(v));
    });
    const startRow = row2HasNum ? 2 : 3;
    const sortableRows = rowIndicesWithData.filter((r) => r >= startRow);
    const dataRows = sortableRows.filter((r) => {
      const aVal = cells[`A${r}`]?.value || '';
      return (
        !aVal.includes('最高') &&
        !aVal.includes('畅销') &&
        !aVal.includes('合计') &&
        !aVal.includes('平均')
      );
    });

    if (dataRows.length < 2) {
      onChange({ ...value, sortInfo: { column: colLetter, order } });
      return;
    }

    const rowSnapshots = dataRows.map((r) => {
      const rowData: Record<string, ExcelCell> = {};
      for (const c of COLS) {
        if (cells[`${c}${r}`]) rowData[c] = { ...cells[`${c}${r}`] };
      }
      const sortRaw =
        computed[`${colLetter}${r}`] || cells[`${colLetter}${r}`]?.value || '';
      return { r, rowData, sortRaw };
    });

    rowSnapshots.sort((a, b) => {
      const na = Number(a.sortRaw);
      const nb = Number(b.sortRaw);
      if (Number.isFinite(na) && Number.isFinite(nb)) {
        return order === 'asc' ? na - nb : nb - na;
      }
      return order === 'asc'
        ? a.sortRaw.localeCompare(b.sortRaw)
        : b.sortRaw.localeCompare(a.sortRaw);
    });

    const nextCells = { ...cells };
    dataRows.forEach((targetRow, idx) => {
      const snap = rowSnapshots[idx];
      for (const c of COLS) {
        if (snap.rowData[c]) {
          nextCells[`${c}${targetRow}`] = snap.rowData[c];
        } else {
          delete nextCells[`${c}${targetRow}`];
        }
      }
    });

    onChange({
      ...value,
      cells: nextCells,
      sortInfo: { column: colLetter, order },
    });
  };

  const handleApplyFilter = () => {
    if (readOnly) return;
    const parsed = parseCellRef(anchorRef);
    const colLetter = parsed ? indexToCol(parsed.col) : 'A';
    onChange({
      ...value,
      filterInfo: filterKeyword.trim()
        ? { column: colLetter, keyword: filterKeyword.trim() }
        : undefined,
    });
    setShowFilterModal(false);
  };

  const handleOpenChartModal = () => {
    // Smartly pre-populate ranges if user pre-selected a multi-cell block
    if (selectionRect && selectionRect.maxRow > selectionRect.minRow) {
      const labelCol = indexToCol(selectionRect.minCol);
      const dataCol = indexToCol(
        selectionRect.maxCol > selectionRect.minCol
          ? selectionRect.maxCol
          : selectionRect.minCol + 1
      );
      setChartLabelRange(
        `${labelCol}${selectionRect.minRow}:${labelCol}${selectionRect.maxRow}`
      );
      setChartDataRange(
        `${dataCol}${selectionRect.minRow}:${dataCol}${selectionRect.maxRow}`
      );
    }
    setShowChartModal(true);
  };

  const handleInsertChart = () => {
    if (readOnly) return;
    const nextChart: ExcelChart = {
      id: `chart-${Date.now()}`,
      type: chartType,
      title: chartTitle.trim() || '图表',
      labelRange: chartLabelRange.trim().toUpperCase(),
      dataRange: chartDataRange.trim().toUpperCase(),
    };
    onChange({ ...value, charts: [...charts, nextChart] });
    setShowChartModal(false);
  };

  const handleCellMouseDown = (ref: string) => {
    if (isFillDragging) return;
    setAnchorRef(ref);
    setRangeText(ref);
    setIsDragging(true);
    editSnapshotRef.current = {
      ref,
      formula: cells[ref]?.formula || '',
      value: cells[ref]?.value || '',
    };
  };

  const handleCellMouseEnter = (ref: string) => {
    if (isFillDragging) {
      setFillTargetRef(ref);
      return;
    }
    if (!isDragging) return;
    if (ref === anchorRef) {
      setRangeText(ref);
    } else {
      setRangeText(`${anchorRef}:${ref}`);
    }
  };

  const handleGlobalMouseUp = () => {
    if (isFillDragging && fillTargetRef) {
      performFillTo(fillTargetRef);
    }
    setIsDragging(false);
    setIsFillDragging(false);
    setFillTargetRef(null);
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    ref: string
  ) => {
    const pos = parseCellRef(ref);
    if (!pos) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextRow = Math.min(ROWS.length, pos.row + 1);
      focusCell(`${indexToCol(pos.col)}${nextRow}`);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const delta = e.shiftKey ? -1 : 1;
      const nextCol = Math.max(0, Math.min(COLS.length - 1, pos.col + delta));
      focusCell(`${indexToCol(nextCol)}${pos.row}`);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const snap = editSnapshotRef.current;
      if (snap && snap.ref === ref) {
        updateCellRaw(ref, snap.formula || snap.value);
      }
      e.currentTarget.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextRow = Math.min(ROWS.length, pos.row + 1);
      focusCell(`${indexToCol(pos.col)}${nextRow}`);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextRow = Math.max(1, pos.row - 1);
      focusCell(`${indexToCol(pos.col)}${nextRow}`);
    }
  };

  const getMergeBounds = (ref: string) => {
    const pos = parseCellRef(ref);
    if (!pos) return null;
    for (const m of merges) {
      const [s, e] = m.split(':');
      const sp = parseCellRef(s);
      const ep = parseCellRef(e);
      if (!sp || !ep) continue;
      const minC = Math.min(sp.col, ep.col);
      const maxC = Math.max(sp.col, ep.col);
      const minR = Math.min(sp.row, ep.row);
      const maxR = Math.max(sp.row, ep.row);
      if (
        pos.col >= minC &&
        pos.col <= maxC &&
        pos.row >= minR &&
        pos.row <= maxR
      ) {
        if (pos.col === minC && pos.row === minR) {
          return {
            isOrigin: true,
            colSpan: maxC - minC + 1,
            rowSpan: maxR - minR + 1,
          };
        }
        return { isOrigin: false, colSpan: 1, rowSpan: 1 };
      }
    }
    return null;
  };

  const fillPreviewRect = useMemo(() => {
    if (!isFillDragging || !fillTargetRef || !selectionRect) return null;
    const tp = parseCellRef(fillTargetRef);
    if (!tp) return null;
    if (tp.row > selectionRect.maxRow) {
      return {
        minCol: selectionRect.minCol,
        maxCol: selectionRect.maxCol,
        minRow: selectionRect.minRow,
        maxRow: tp.row,
      };
    }
    if (tp.col > selectionRect.maxCol) {
      return {
        minCol: selectionRect.minCol,
        maxCol: tp.col,
        minRow: selectionRect.minRow,
        maxRow: selectionRect.maxRow,
      };
    }
    return null;
  }, [isFillDragging, fillTargetRef, selectionRect]);

  const isMergedActive = Boolean(
    rangeText.includes(':') && merges.includes(rangeText.toUpperCase())
  );

  return (
    <div
      className="flex flex-col h-full bg-white rounded-xl border border-slate-200 overflow-hidden select-none"
      onMouseUp={handleGlobalMouseUp}
    >
      {/* Excel-style Ribbon Toolbar */}
      {!readOnly && (
        <div className="bg-slate-50 border-b border-slate-200 px-2.5 py-2 flex flex-wrap items-center gap-1.5">
          {/* Group 1: Font & Fill */}
          <div className="flex items-center gap-1 pr-1.5 border-r border-slate-200">
            <button
              type="button"
              title="加粗 (Ctrl+B)"
              onClick={() => applyStyleToSelection({ bold: !activeCell.bold })}
              className={`h-8 w-8 rounded flex items-center justify-center transition-colors ${
                activeCell.bold
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Bold className="w-4 h-4" />
            </button>

            <select
              aria-label="填充色"
              title="填充颜色"
              value={activeCell.bgColor || ''}
              onChange={(e) =>
                applyStyleToSelection({ bgColor: e.target.value })
              }
              className="h-8 px-2 text-xs border border-slate-200 rounded bg-white text-slate-700"
            >
              <option value="">无填充</option>
              <option value="#E0F2FE">浅蓝 (#E0F2FE)</option>
              <option value="#DCFCE7">浅绿 (#DCFCE7)</option>
              <option value="#FEF9C3">浅黄 (#FEF9C3)</option>
              <option value="#F1F5F9">浅灰 (#F1F5F9)</option>
            </select>
          </div>

          {/* Group 2: Alignment & Merge */}
          <div className="flex items-center gap-1 pr-1.5 border-r border-slate-200">
            <button
              type="button"
              title="左对齐"
              onClick={() => applyStyleToSelection({ align: 'left' })}
              className={`h-8 w-8 rounded flex items-center justify-center transition-colors ${
                activeCell.align === 'left'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="居中对齐"
              onClick={() => applyStyleToSelection({ align: 'center' })}
              className={`h-8 w-8 rounded flex items-center justify-center transition-colors ${
                activeCell.align === 'center'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="右对齐"
              onClick={() => applyStyleToSelection({ align: 'right' })}
              className={`h-8 w-8 rounded flex items-center justify-center transition-colors ${
                activeCell.align === 'right'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <AlignRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              title="合并后居中（再次点击取消合并）"
              onClick={handleToggleMerge}
              className={`h-8 px-2 rounded flex items-center gap-1 text-xs font-medium whitespace-nowrap transition-colors ${
                isMergedActive
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Merge className="w-3.5 h-3.5" />
              <span>合并后居中</span>
            </button>
          </div>

          {/* Group 3: Number Format & Borders */}
          <div className="flex items-center gap-1 pr-1.5 border-r border-slate-200">
            <select
              aria-label="数字格式"
              title="数字格式"
              value={activeCell.numberFormat || 'general'}
              onChange={(e) =>
                applyStyleToSelection({
                  numberFormat: e.target.value as ExcelCell['numberFormat'],
                })
              }
              className="h-8 px-2 text-xs border border-slate-200 rounded bg-white text-slate-700"
            >
              <option value="general">常规</option>
              <option value="number2">数值 (2位小数)</option>
              <option value="percent">百分比 (%)</option>
              <option value="currency">货币 (¥)</option>
            </select>

            <button
              type="button"
              title="所有框线"
              onClick={() =>
                applyStyleToSelection({ border: !activeCell.border })
              }
              className={`h-8 px-2 rounded flex items-center gap-1 text-xs font-medium whitespace-nowrap transition-colors ${
                activeCell.border
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>边框</span>
            </button>
          </div>

          {/* Group 4: AutoSum Formula */}
          <div
            ref={sumMenuRef}
            className="relative flex items-center pr-1.5 border-r border-slate-200"
          >
            <button
              type="button"
              title="插入自动求和公式 =SUM(...)"
              onClick={() => handleInsertAutoSum('SUM')}
              className="h-8 pl-2 pr-1.5 rounded-l flex items-center gap-1 text-xs font-medium text-slate-700 hover:bg-slate-200/70 whitespace-nowrap"
            >
              <Sigma className="w-3.5 h-3.5 text-emerald-700" />
              <span>自动求和</span>
            </button>
            <button
              type="button"
              aria-label="选择汇总函数"
              onClick={() => setShowSumMenu((v) => !v)}
              className="h-8 px-1 rounded-r text-slate-600 hover:bg-slate-200/70 flex items-center"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showSumMenu && (
              <div className="absolute left-0 top-9 z-40 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-xs">
                {AUTO_SUM_ITEMS.map((item) => (
                  <button
                    key={item.fn}
                    type="button"
                    onClick={() => handleInsertAutoSum(item.fn)}
                    className="w-full text-left px-3 py-1.5 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 font-mono"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Group 5: Sort & Filter */}
          <div className="flex items-center gap-1 pr-1.5 border-r border-slate-200">
            <button
              type="button"
              title="按当前选中列升序排列"
              onClick={() => handleSort('asc')}
              className={`h-8 px-2 rounded flex items-center gap-1 text-xs font-medium whitespace-nowrap transition-colors ${
                value.sortInfo?.order === 'asc'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <ArrowUpAZ className="w-3.5 h-3.5" />
              <span>升序</span>
            </button>
            <button
              type="button"
              title="按当前选中列降序排列"
              onClick={() => handleSort('desc')}
              className={`h-8 px-2 rounded flex items-center gap-1 text-xs font-medium whitespace-nowrap transition-colors ${
                value.sortInfo?.order === 'desc'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <ArrowDownZA className="w-3.5 h-3.5" />
              <span>降序</span>
            </button>
            <button
              type="button"
              title="按当前选中列筛选"
              onClick={() => {
                setFilterKeyword(value.filterInfo?.keyword || '');
                setShowFilterModal(true);
              }}
              className={`h-8 px-2 rounded flex items-center gap-1 text-xs font-medium whitespace-nowrap transition-colors ${
                value.filterInfo
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>筛选</span>
            </button>
          </div>

          {/* Group 6: Chart */}
          <button
            type="button"
            onClick={handleOpenChartModal}
            className="h-8 px-2.5 rounded flex items-center gap-1 text-xs font-medium text-slate-700 hover:bg-slate-200/70 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-sky-700" />
            <span>插入图表</span>
          </button>
        </div>
      )}

      {/* Excel Name Box + fx Formula Bar */}
      {!readOnly && (
        <div className="bg-white border-b border-slate-200 px-3 py-1.5 flex items-center gap-2 text-xs">
          <input
            type="text"
            aria-label="名称框"
            value={rangeText}
            onChange={(e) => setRangeText(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const rect = normalizeRangeRect(e.currentTarget.value);
                if (rect) {
                  setAnchorRef(`${indexToCol(rect.minCol)}${rect.minRow}`);
                }
              }
            }}
            className="w-24 h-7 px-2 border border-slate-300 rounded bg-white font-mono text-center text-slate-800 focus:outline-none focus:border-emerald-600"
            title="名称框：输入单元格或区域如 A1:E1 后按回车"
          />
          <div className="h-5 w-px bg-slate-200" />
          <span
            className="font-serif italic font-bold text-slate-600 px-1 text-sm"
            title="编辑栏"
          >
            fx
          </span>
          <input
            type="text"
            aria-label="公式编辑栏"
            value={formulaBarVal}
            onChange={(e) => updateCellRaw(anchorRef, e.target.value)}
            onKeyDown={(e) => handleCellKeyDown(e, anchorRef)}
            placeholder="输入数值、文字或以 = 开头的公式（如 =SUM(B3:D3)），完成后按 Enter"
            className="flex-1 h-7 px-2.5 border border-slate-300 rounded font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
      )}

      {/* Spreadsheet Grid + Charts */}
      <div className="flex-1 overflow-auto p-3 space-y-4">
        <table className="border-collapse text-xs tabular-nums min-w-full">
          <thead>
            <tr>
              <th className="w-10 h-7 bg-slate-100 border border-slate-300 text-slate-400 font-medium" />
              {COLS.map((c, cIdx) => {
                const isColActive =
                  selectionRect &&
                  cIdx >= selectionRect.minCol &&
                  cIdx <= selectionRect.maxCol;
                const isFilteredCol = value.filterInfo?.column === c;
                return (
                  <th
                    key={c}
                    onClick={() => {
                      setAnchorRef(`${c}1`);
                      setRangeText(`${c}1:${c}${ROWS.length}`);
                    }}
                    className={`min-w-[88px] h-7 border border-slate-300 font-semibold cursor-pointer transition-colors ${
                      isColActive
                        ? 'bg-emerald-50 text-emerald-800 border-b-2 border-b-emerald-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                    title={`点击选中 ${c} 列`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>{c}</span>
                      {isFilteredCol && (
                        <Filter className="w-3 h-3 text-emerald-700" />
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => {
              if (value.filterInfo && r > 1) {
                const fCol = value.filterInfo.column;
                const fKw = value.filterInfo.keyword;
                const val =
                  computed[`${fCol}${r}`] || cells[`${fCol}${r}`]?.value || '';
                if (!val.includes(fKw)) return null;
              }

              const isRowActive =
                selectionRect &&
                r >= selectionRect.minRow &&
                r <= selectionRect.maxRow;

              return (
                <tr key={r}>
                  <td
                    onClick={() => {
                      setAnchorRef(`A${r}`);
                      setRangeText(`A${r}:${COLS[COLS.length - 1]}${r}`);
                    }}
                    className={`border border-slate-300 text-center font-medium h-8 cursor-pointer transition-colors ${
                      isRowActive
                        ? 'bg-emerald-50 text-emerald-800 border-r-2 border-r-emerald-600'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200/70'
                    }`}
                    title={`点击选中第 ${r} 行`}
                  >
                    {r}
                  </td>
                  {COLS.map((c, cIdx) => {
                    const ref = `${c}${r}`;
                    const mergeInfo = getMergeBounds(ref);
                    if (mergeInfo && !mergeInfo.isOrigin) return null;

                    const cell = cells[ref];
                    const isSelected = selectedRefs.includes(ref);
                    const isAnchor = anchorRef === ref;
                    const isFillHandleCorner =
                      !readOnly && fillHandleTargetCorner === ref;
                    const isInFillPreview = Boolean(
                      fillPreviewRect &&
                        cIdx >= fillPreviewRect.minCol &&
                        cIdx <= fillPreviewRect.maxCol &&
                        r >= fillPreviewRect.minRow &&
                        r <= fillPreviewRect.maxRow
                    );

                    const displayRaw = cell?.formula
                      ? computed[ref] || ''
                      : cell?.value || '';
                    const displayText = formatExcelDisplay(
                      displayRaw,
                      cell?.numberFormat
                    );

                    return (
                      <td
                        key={ref}
                        colSpan={mergeInfo?.colSpan || 1}
                        rowSpan={mergeInfo?.rowSpan || 1}
                        onMouseDown={() => handleCellMouseDown(ref)}
                        onMouseEnter={() => handleCellMouseEnter(ref)}
                        className={`h-8 px-1.5 relative ${
                          cell?.border
                            ? 'border border-slate-700'
                            : 'border border-slate-200'
                        } ${
                          isAnchor
                            ? 'outline-2 -outline-offset-2 outline-emerald-700 z-10'
                            : isSelected
                              ? 'bg-emerald-50/70'
                              : ''
                        } ${
                          isInFillPreview
                            ? 'ring-1 ring-inset ring-dashed ring-emerald-600 bg-emerald-50/40'
                            : ''
                        }`}
                        style={{
                          backgroundColor: isSelected
                            ? undefined
                            : cell?.bgColor || undefined,
                          color: cell?.color || '#0F172A',
                          fontWeight: cell?.bold ? 700 : 400,
                          textAlign:
                            cell?.align || (mergeInfo ? 'center' : 'left'),
                        }}
                      >
                        {isAnchor && !readOnly ? (
                          <input
                            ref={(el) => {
                              cellInputRefs.current[ref] = el;
                            }}
                            type="text"
                            value={cell?.formula || cell?.value || ''}
                            onChange={(e) => updateCellRaw(ref, e.target.value)}
                            onKeyDown={(e) => handleCellKeyDown(e, ref)}
                            className="w-full h-full bg-transparent focus:outline-none font-mono"
                          />
                        ) : (
                          <span className="block truncate">{displayText}</span>
                        )}

                        {/* Excel Fill Handle (■) at bottom-right of active selection */}
                        {isFillHandleCorner && (
                          <div
                            title="向下/向右拖动自动填充公式（双击可快速填充到底部数据行）"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setIsFillDragging(true);
                              setFillTargetRef(ref);
                            }}
                            onDoubleClick={handleFillHandleDoubleClick}
                            className="w-2.5 h-2.5 bg-emerald-700 border border-white absolute -right-1 -bottom-1 cursor-crosshair z-20 rounded-[1px]"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Rendered Charts */}
        {charts.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            {charts.map((ch) => {
              const labels = expandRange(ch.labelRange).map(
                (r) => computed[r] || cells[r]?.value || r
              );
              const dataVals = expandRange(ch.dataRange).map((r) => {
                const n = Number(computed[r] || cells[r]?.value || 0);
                return Number.isFinite(n) ? n : 0;
              });
              const maxVal = Math.max(1, ...dataVals);
              const palette = ['#0284C7', '#0D9488', '#0369A1', '#14B8A6', '#38BDF8'];

              return (
                <div
                  key={ch.id}
                  className="border border-slate-200 rounded-lg p-3 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {ch.title}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{ch.dataRange}</span>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...value,
                              charts: charts.filter((x) => x.id !== ch.id),
                            })
                          }
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {ch.type === 'column' && (
                    <svg viewBox="0 0 360 170" className="w-full h-44">
                      <line
                        x1="36"
                        y1="140"
                        x2="345"
                        y2="140"
                        stroke="#CBD5E1"
                      />
                      {dataVals.map((val, idx) => {
                        const slotW = 300 / Math.max(1, dataVals.length);
                        const barW = Math.min(40, slotW * 0.6);
                        const h = (val / maxVal) * 105;
                        const x = 40 + idx * slotW + (slotW - barW) / 2;
                        const y = 140 - h;
                        return (
                          <g key={idx}>
                            <rect
                              x={x}
                              y={y}
                              width={barW}
                              height={h}
                              rx="3"
                              fill={palette[idx % palette.length]}
                            />
                            <text
                              x={x + barW / 2}
                              y={y - 4}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#334155"
                            >
                              {val}
                            </text>
                            <text
                              x={x + barW / 2}
                              y={155}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#475569"
                            >
                              {(labels[idx] || '').slice(0, 6)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}

                  {ch.type === 'line' && (
                    <svg viewBox="0 0 360 170" className="w-full h-44">
                      <line
                        x1="36"
                        y1="140"
                        x2="345"
                        y2="140"
                        stroke="#CBD5E1"
                      />
                      {dataVals.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#0284C7"
                          strokeWidth="2.5"
                          points={dataVals
                            .map((val, idx) => {
                              const x =
                                50 +
                                (idx * 280) / Math.max(1, dataVals.length - 1);
                              const y = 140 - (val / maxVal) * 105;
                              return `${x},${y}`;
                            })
                            .join(' ')}
                        />
                      )}
                      {dataVals.map((val, idx) => {
                        const x =
                          50 + (idx * 280) / Math.max(1, dataVals.length - 1);
                        const y = 140 - (val / maxVal) * 105;
                        return (
                          <g key={idx}>
                            <circle cx={x} cy={y} r="4" fill="#0D9488" />
                            <text
                              x={x}
                              y={y - 7}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#334155"
                            >
                              {val}
                            </text>
                            <text
                              x={x}
                              y={155}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#475569"
                            >
                              {(labels[idx] || '').slice(0, 6)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}

                  {ch.type === 'pie' && (() => {
                    const sum = Math.max(
                      1,
                      dataVals.reduce((a, b) => a + b, 0)
                    );
                    let acc = 0;
                    return (
                      <div className="flex items-center gap-4">
                        <svg viewBox="0 0 140 140" className="w-36 h-36">
                          {dataVals.map((val, idx) => {
                            const startAngle = (acc / sum) * 2 * Math.PI;
                            acc += val;
                            const endAngle = (acc / sum) * 2 * Math.PI;
                            const x1 = 70 + 55 * Math.cos(startAngle);
                            const y1 = 70 + 55 * Math.sin(startAngle);
                            const x2 = 70 + 55 * Math.cos(endAngle);
                            const y2 = 70 + 55 * Math.sin(endAngle);
                            const large =
                              endAngle - startAngle > Math.PI ? 1 : 0;
                            const d = `M 70 70 L ${x1} ${y1} A 55 55 0 ${large} 1 ${x2} ${y2} Z`;
                            return (
                              <path
                                key={idx}
                                d={d}
                                fill={palette[idx % palette.length]}
                              />
                            );
                          })}
                        </svg>
                        <div className="space-y-1 text-xs">
                          {labels.map((lb, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-sm inline-block"
                                style={{
                                  backgroundColor:
                                    palette[idx % palette.length],
                                }}
                              />
                              <span>
                                {lb}: {dataVals[idx]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Excel-style Bottom Sheet Tab & Live Selection Status Bar */}
      <div className="bg-slate-100 border-t border-slate-200 px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex items-center gap-3">
          <div className="px-3 py-0.5 bg-white border border-slate-300 border-b-2 border-b-emerald-600 rounded-t text-emerald-800 font-semibold">
            Sheet1
          </div>
          {value.filterInfo && (
            <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
              <span>
                已筛选 {value.filterInfo.column} 列（包含“{value.filterInfo.keyword}”）
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onChange({ ...value, filterInfo: undefined })}
                  className="text-slate-500 hover:text-slate-900"
                  title="清除筛选"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 tabular-nums font-mono text-[11px] text-slate-600">
          {selectionStats.numericCount >= 2 && (
            <>
              <span>平均值: {selectionStats.avg}</span>
              <span>求和: {selectionStats.sum}</span>
            </>
          )}
          <span>计数: {selectionStats.nonEmptyCount}</span>
          <span className="hidden sm:inline text-slate-400">
            双击单元格右下角绿点可自动填充公式
          </span>
        </div>
      </div>

      {/* Insert Chart Modal */}
      {showChartModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 w-full max-w-md space-y-4">
            <h3 className="text-base font-semibold text-slate-900">插入图表</h3>
            <div className="space-y-3 text-sm">
              <div className="space-y-1">
                <span className="text-slate-600">图表类型</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { v: 'column', l: '柱形图' },
                      { v: 'line', l: '折线图' },
                      { v: 'pie', l: '饼图' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.v}
                      type="button"
                      onClick={() => setChartType(t.v)}
                      className={`py-2 rounded-lg border text-sm font-medium ${
                        chartType === t.v
                          ? 'border-sky-600 bg-sky-50 text-sky-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-slate-600">图表标题</span>
                <input
                  type="text"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-slate-600">类别标签区域</span>
                  <input
                    type="text"
                    value={chartLabelRange}
                    onChange={(e) => setChartLabelRange(e.target.value)}
                    placeholder="如 A2:A5"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-600">数值数据区域</span>
                  <input
                    type="text"
                    value={chartDataRange}
                    onChange={(e) => setChartDataRange(e.target.value)}
                    placeholder="如 C2:C5"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChartModal(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleInsertChart}
                className="px-4 py-2 text-sm bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-medium"
              >
                生成图表
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 w-full max-w-sm space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              数据筛选（按当前列 {anchorRef.replace(/\d+/, '')}）
            </h3>
            <input
              type="text"
              value={filterKeyword}
              onChange={(e) => setFilterKeyword(e.target.value)}
              placeholder="输入筛选关键词，留空表示清除筛选"
              className="w-full h-9 px-3 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleApplyFilter}
                className="px-4 py-2 text-sm bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-medium"
              >
                应用筛选
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
