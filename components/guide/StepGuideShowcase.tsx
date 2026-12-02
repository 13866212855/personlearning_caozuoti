'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  Database,
  DraftingCompass,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GitBranch,
  Lightbulb,
  ListOrdered,
  MousePointerClick,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  TrendingUp,
  Triangle,
  Wrench,
} from 'lucide-react';
import type { QuestionType, SubjectId } from '@/lib/types';
import { getSubjectForType } from '@/lib/subjects';

interface DemoFrame {
  title: string;
  actionText: string;
  highlightControl: string;
  tip: string;
  // Visual stage parameters per simulator family
  stageState: {
    // Word
    selectedPara?: number;
    paraStyled?: boolean;
    showFindBar?: boolean;
    replacedText?: boolean;
    hasTable?: boolean;
    tableFilled?: boolean;
    hasImage?: boolean;
    headerEdited?: boolean;
    pageSetupApplied?: boolean;
    // Excel
    rangeBox?: string;
    formulaBar?: string;
    cellValue?: string;
    styledHeader?: boolean;
    mergedTitle?: boolean;
    showChart?: boolean;
    sortedDesc?: boolean;
    filtered?: boolean;
    excelAutoSum?: boolean;
    excelFillHandle?: boolean;
    // Web
    activeFile?: string;
    filesList?: string[];
    codeSnippet?: string;
    previewHeading?: string;
    previewStyled?: boolean;
    // File
    currentPath?: string;
    selectedFile?: string;
    filesInDir?: Array<{ name: string; kind: 'folder' | 'file' | 'shortcut'; badge?: string }>;
    clipboardNotice?: string;
    propsModal?: boolean;
    // Python
    pyCode?: string;
    pyStdin?: string;
    pyStdout?: string;
    pyBadge?: string;
    // Database / SQL
    sqlText?: string;
    sqlTableName?: string;
    sqlTableCols?: string[];
    sqlTableRows?: Array<Array<string | number>>;
    sqlResultCols?: string[];
    sqlResultRows?: Array<Array<string | number>>;
    sqlActionNote?: string;
    // GT - Sketch3View
    sketchShowHidden?: boolean;
    sketchCenterLine?: boolean;
    sketchDimText?: string;
    sketchTargetView?: 'front' | 'left' | 'top' | 'dim';
    sketchTargetStyle?: 'solid' | 'dashed' | 'center' | 'erase';
    sketchTargetCoords?: { x1: number; y1: number; x2: number; y2: number };
    sketchStageAction?: 'select_tool' | 'draw_line' | 'erase_line' | 'fill_dim';
    sketchTargetDimLabel?: string;
    // GT - Circuit
    circuitWired?: boolean;
    circuitPowered?: boolean;
    circuitLedOn?: boolean;
    circuitEnvText?: string;
    circuitFocusMode?: 'wire' | 'power' | 'env' | 'param';
    circuitTargetPins?: [string, string];
    circuitStepAction?: 'click_pin_1' | 'click_pin_2' | 'toggle_power' | 'adjust_env' | 'set_param';
    // GT - Structure
    structHasBrace?: boolean;
    structJoint?: 'rigid' | 'hinged';
    structStable?: boolean;
    structFocusMode?: 'material_brace' | 'joint_width' | 'load_test';
    structTargetNodes?: [string, string];
    structMaterialLabel?: string;
    // GT - Control
    controlClosed?: boolean;
    controlFeedback?: boolean;
    controlSlotsReady?: boolean;
    controlFocusMode?: 'mode' | 'feedback' | 'slot';
    controlTargetSlot?: string;
    // GT - Craft
    craftSteps?: string[];
    craftToolsReady?: boolean;
    craftCaliperText?: string;
    craftFocusMode?: 'order' | 'tool' | 'safety' | 'caliper';
    craftTargetStep?: string;
    craftTargetTool?: string;
    // Math2 (高二数学·安徽同步)
    mathTitle?: string;
    mathHighlight?: string;
    mathFormula?: string;
    mathPoints?: string[];
    mathStatus?: string;
    mathSignRows?: Array<{ interval: string; sign: string; mono: string }>;
    mathTerms?: string[];
  };
}

export interface GuideTopicConfig {
  id: string;
  category: QuestionType;
  label: string;
  summary: string;
  pitfall: string;
  frames: DemoFrame[];
}

export const GUIDE_TOPICS: GuideTopicConfig[] = [
  // ================= WORD =================
  {
    id: 'word_paragraph_style',
    category: 'word',
    label: 'Word 段落格式设置',
    summary: '先单击选中目标段落（看到蓝色虚线框），再点工具栏设置字体、字号、对齐或行距。',
    pitfall: '光标没有点进目标段落时，点工具栏按钮不会影响该段落！务必先看到段落四周出现蓝色虚线框。',
    frames: [
      {
        title: '第 1 步：单击选中要修改的段落',
        actionText: '用鼠标单击右侧白色纸张上的第 1 段标题文字，确认段落四周出现蓝色虚线选中框。',
        highlightControl: 'para_0',
        tip: '一次只调整同一格式要求的段落，选中框出现在哪一段，格式就作用在哪一段。',
        stageState: { selectedPara: 0, paraStyled: false },
      },
      {
        title: '第 2 步：在工具栏选择字体、字号与对齐',
        actionText: '保持段落选中状态，在顶部工具栏将「字体」选为黑体、「字号」选 18pt，并点击「居中对齐」和「B」加粗。',
        highlightControl: 'toolbar_style',
        tip: '工具栏按钮变成蓝色高亮表示已开启该格式。',
        stageState: { selectedPara: 0, paraStyled: true },
      },
      {
        title: '第 3 步：核对页面最终效果',
        actionText: '观察纸张中的标题是否已变为黑体、加粗且居中显示，确认无误即可进行下一步。',
        highlightControl: 'para_0',
        tip: '如需设置“首行缩进 2 字符”或“行距 1.5”，同样先点中正文段落，再点「缩进2字符」和「行距」下拉框。',
        stageState: { selectedPara: 0, paraStyled: true },
      },
    ],
  },
  {
    id: 'word_find_replace',
    category: 'word',
    label: 'Word 查找与全部替换',
    summary: '通过「查找替换」工具一次性把全文指定错词替换为正确词汇。',
    pitfall: '一定要点蓝色的「全部替换」，且“查找内容”和“替换为”前后都不要多敲空格。',
    frames: [
      {
        title: '第 1 步：打开查找替换栏',
        actionText: '点击 Word 工具栏上的「查找替换」按钮，展开蓝底替换操作条。',
        highlightControl: 'btn_find',
        tip: '不需要自己用眼睛一个个找，使用「查找替换」既快又不容易漏掉。',
        stageState: { showFindBar: false, replacedText: false },
      },
      {
        title: '第 2 步：填写查找内容与替换为',
        actionText: '在“查找内容”填入原词，在“替换为”填入新词，然后点击蓝色「全部替换」按钮。',
        highlightControl: 'find_bar_btn',
        tip: '确认两个输入框里没有多余空格，再点击「全部替换」。',
        stageState: { showFindBar: true, replacedText: false },
      },
      {
        title: '第 3 步：确认文档全部替换完成',
        actionText: '检查正文所有位置的目标词都已更新为新词。',
        highlightControl: 'para_1',
        tip: '如果漏了一处没替换，系统判分时就会判定为未通过。',
        stageState: { showFindBar: true, replacedText: true },
      },
    ],
  },
  {
    id: 'word_edit_text',
    category: 'word',
    label: 'Word 段落文本编辑与新增',
    summary: '在已有段落修改文字，或使用「新增段落」添加新一段文字。',
    pitfall: '仔细核对标点符号和关键字，避免多字、少字或错别字。',
    frames: [
      {
        title: '第 1 步：点进段落或点击新增段落',
        actionText: '需要改某一段就直接点进文字修改；如需新起一段，点击工具栏「新增段落」。',
        highlightControl: 'btn_add_para',
        tip: '每点一次「新增段落」会在文档末尾增加一个独立段落。',
        stageState: { selectedPara: 1, paraStyled: false },
      },
      {
        title: '第 2 步：准确输入要求文字',
        actionText: '在段落输入框内输入题目指定的关键词和句子，完成后核对一遍。',
        highlightControl: 'para_1',
        tip: '中文句子注意使用中文标点（如句号、逗号）。',
        stageState: { selectedPara: 1, replacedText: true },
      },
    ],
  },
  {
    id: 'word_table',
    category: 'word',
    label: 'Word 插入与填写表格',
    summary: '点击「插入表格」设置正确行数与列数，再点进单元格填写内容。',
    pitfall: '“几行几列”最容易填反！横着数是一行（上下排），竖着数是一列（左右格）。',
    frames: [
      {
        title: '第 1 步：点击「插入表格」设置行列数',
        actionText: '在工具栏点击「插入表格」，在弹窗中分别输入正确的“行数”和“列数”，点击「确定插入」。',
        highlightControl: 'btn_table',
        tip: '例如“3行2列”表示上下共 3 排、左右共 2 格。',
        stageState: { hasTable: false },
      },
      {
        title: '第 2 步：在表格第一行输入表头',
        actionText: '用鼠标单击表格第一行的每个格子，按顺序输入表头名称。',
        highlightControl: 'table_area',
        tip: '表头文字要与题目完全一致。',
        stageState: { hasTable: true, tableFilled: false },
      },
      {
        title: '第 3 步：填写数据行并核对',
        actionText: '依次点进下方数据单元格，输入完整内容。',
        highlightControl: 'table_area',
        tip: '每个格子里不要留多余的回车或空格。',
        stageState: { hasTable: true, tableFilled: true },
      },
    ],
  },
  {
    id: 'word_image',
    category: 'word',
    label: 'Word 插入图片与设置说明',
    summary: '点击「插入图片」，选定题目素材并按要求填写替代文本（alt）。',
    pitfall: '题目如果提到图片说明或替代文本，务必在弹窗的“图片说明(alt)”输入框填写！',
    frames: [
      {
        title: '第 1 步：点击「插入图片」打开素材框',
        actionText: '点击工具栏「插入图片」按钮，选择题目配套图片素材。',
        highlightControl: 'btn_image',
        tip: '只能使用题目提供的本地素材，不要留空。',
        stageState: { hasImage: false },
      },
      {
        title: '第 2 步：填写替代文本并确认插入',
        actionText: '填好“图片说明(alt)”与宽度后点击「插入图片」，页面下方即显示图片。',
        highlightControl: 'image_area',
        tip: '插入后可再核对图片的对齐方式或宽度要求。',
        stageState: { hasImage: true },
      },
    ],
  },
  {
    id: 'word_header_footer',
    category: 'word',
    label: 'Word 页眉与页脚设置',
    summary: '在白色模拟纸张最顶部虚线框输入页眉，在最底部虚线框输入页脚。',
    pitfall: '页眉和页脚都有独立的虚线输入框，千万不要误写进正文第一段里！',
    frames: [
      {
        title: '第 1 步：找到纸张顶部的页眉虚线框',
        actionText: '滚动到白色文档最上方，单击虚线框「点击此处编辑页眉...」。',
        highlightControl: 'header_box',
        tip: '页眉区域位于正文标题的上方，有浅色虚线边框提示。',
        stageState: { headerEdited: false },
      },
      {
        title: '第 2 步：输入页眉/页脚文字',
        actionText: '输入题目要求的页眉文字（如需设置页脚，滚动到纸张最底部同理输入）。',
        highlightControl: 'header_box',
        tip: '输入完毕直接点空白处或下一步即可自动保存。',
        stageState: { headerEdited: true },
      },
    ],
  },
  {
    id: 'word_page_setup',
    category: 'word',
    label: 'Word 页面设置（方向与页边距）',
    summary: '点击「页面设置」弹窗调整纸张方向（纵向/横向）和上下左右边距数值。',
    pitfall: '页边距输入框只需要填纯数字（例如 2.5），不要自己输入“cm”或“厘米”。',
    frames: [
      {
        title: '第 1 步：打开「页面设置」弹窗',
        actionText: '点击工具栏最右侧的「页面设置」按钮。',
        highlightControl: 'btn_page_setup',
        tip: '按钮位于 Word 工具栏最右边。',
        stageState: { pageSetupApplied: false },
      },
      {
        title: '第 2 步：设置方向和边距并应用',
        actionText: '选择“纵向”或“横向”，输入上/下/左/右页边距数值，点击「应用设置」。',
        highlightControl: 'btn_page_setup',
        tip: '一定记得点击弹窗右下角的「应用设置」按钮才会保存生效。',
        stageState: { pageSetupApplied: true },
      },
    ],
  },

  // ================= EXCEL =================
  {
    id: 'excel_formula',
    category: 'excel',
    label: 'Excel 公式与函数输入',
    summary: '选中目标单元格 → 在 fx 公式栏以英文等号 = 开头输入公式 → 按 Enter 回车确认。',
    pitfall: '① 忘记写开头的等号 =；② 在中文输入法下输入了中文括号（）或中文冒号：！请务必切换为英文半角。',
    frames: [
      {
        title: '第 1 步：单击选中要放公式的单元格',
        actionText: '用鼠标点中要出结果的单元格（例如 D2），确认左上角选区框显示为 D2。',
        highlightControl: 'cell_D2',
        tip: '千万别点在原始数据格子上，结果放哪一格就先点哪一格。',
        stageState: { rangeBox: 'D2', formulaBar: '', cellValue: '' },
      },
      {
        title: '第 2 步：在 fx 输入栏输入英文公式',
        actionText: '点击上方「fx」公式输入栏，切换英文输入法，输入如 =SUM(B2:C2) 或 =AVERAGE(B2:C2)。',
        highlightControl: 'fx_bar',
        tip: '注意 = 、( ) 和冒号 : 全都要用英文半角符号，函数名大小写不限。',
        stageState: { rangeBox: 'D2', formulaBar: '=SUM(B2:C2)', cellValue: '' },
      },
      {
        title: '第 3 步：按 Enter 回车键生成计算结果',
        actionText: '按下键盘「Enter 回车键」确认，单元格自动显示计算结果 183。',
        highlightControl: 'cell_D2',
        tip: '如果格子显示为公式文字本身而没算出数字，说明漏了开头的 = 号！',
        stageState: { rangeBox: 'D2', formulaBar: '=SUM(B2:C2)', cellValue: '183' },
      },
    ],
  },
  {
    id: 'excel_value',
    category: 'excel',
    label: 'Excel 单元格数据录入',
    summary: '单击目标单元格，输入准确文本或数值后按 Enter 确认。',
    pitfall: '输入完成后记得按回车键或点击其它单元格，确保数据已写入表格。',
    frames: [
      {
        title: '第 1 步：选中对应单元格',
        actionText: '点击题目指定的单元格（如 A1），观察左上角名称框确认位置正确。',
        highlightControl: 'cell_A1',
        tip: '列字母在上方（A/B/C/D），行数字在左边（1/2/3...）。',
        stageState: { rangeBox: 'A1', formulaBar: '', cellValue: '' },
      },
      {
        title: '第 2 步：输入内容并回车',
        actionText: '在 fx 栏或格子里输入指定文字或数字，按 Enter 键确认。',
        highlightControl: 'fx_bar',
        tip: '文字前后不要多敲空格。',
        stageState: { rangeBox: 'A1', formulaBar: '信息技术会考成绩单', cellValue: '信息技术会考成绩单' },
      },
    ],
  },
  {
    id: 'excel_style',
    category: 'excel',
    label: 'Excel 选区与单元格格式设置',
    summary: '先选中目标区域（可用鼠标拖动，或直接在左上角选区框输入如 A2:D2），再点工具栏按钮设置格式。',
    pitfall: '选中多行多列区域时，直接点击左上角选区框输入范围（如 B2:D5）比鼠标拖动更准确不漏选！',
    frames: [
      {
        title: '第 1 步：选中目标单元格区域',
        actionText: '用鼠标拖选区域，或直接点击左上角选区框输入 A2:D2 后按回车。',
        highlightControl: 'range_box',
        tip: '区域表示法为「左上角:右下角」，中间用英文冒号连接。',
        stageState: { rangeBox: 'A2:D2', styledHeader: false },
      },
      {
        title: '第 2 步：设置加粗、填充色、对齐、边框或数字格式',
        actionText: '保持区域高亮，依次点击工具栏的「B」加粗、「居中」、「边框」、「填充色」或「数字格式」。',
        highlightControl: 'excel_toolbar',
        tip: '例如保留 2 位小数请在「数字格式」下拉框选“数值 (2位小数)”。',
        stageState: { rangeBox: 'A2:D2', styledHeader: true },
      },
    ],
  },
  {
    id: 'excel_merge',
    category: 'excel',
    label: 'Excel 合并后居中单元格',
    summary: '选中至少 2 个连续单元格（如 A1:D1），再点击「合并后居中」按钮。',
    pitfall: '只点中 A1 一个单元格时点击「合并后居中」是没有效果的！必须先框选多个格子（名称框带冒号）。',
    frames: [
      {
        title: '第 1 步：选中需要合并的连续区域',
        actionText: '在表格中从 A1 拖动到 D1，或直接点击左上角名称框输入「A1:D1」按回车。',
        highlightControl: 'range_box',
        tip: '确认名称框显示的是 A1:D1 而不是单个 A1。',
        stageState: { rangeBox: 'A1:D1', mergedTitle: false },
      },
      {
        title: '第 2 步：点击「合并后居中」按钮',
        actionText: '保持 A1:D1 选中状态，点击工具栏上的「合并后居中」按钮，标题行即合并为一体并自动居中。',
        highlightControl: 'btn_merge',
        tip: '再次点击「合并后居中」即可取消合并。',
        stageState: { rangeBox: 'A1:D1', mergedTitle: true },
      },
    ],
  },
  {
    id: 'excel_chart',
    category: 'excel',
    label: 'Excel 插入统计图表',
    summary: '点击「插入图表」，选择图表类型、填写标题，并分别填好分类标签区域和数据区域。',
    pitfall: '分类标签区域（如 A3:A5）和数据区域（如 D3:D5）的起止行号要一一对应！',
    frames: [
      {
        title: '第 1 步：点击「插入图表」按钮',
        actionText: '在 Excel 工具栏最右侧点击「插入图表」，打开图表配置弹窗。',
        highlightControl: 'btn_chart',
        tip: '生成图表前先在表格里看清哪一列是名称（分类）、哪一列是数值（数据）。',
        stageState: { rangeBox: 'A2:D5', showChart: false },
      },
      {
        title: '第 2 步：选择类型、填标题与区域并生成',
        actionText: '选好柱形图/折线图/饼图，填好“图表标题”、“分类标签区域”和“数据区域”，点击「生成图表」。',
        highlightControl: 'chart_area',
        tip: '所有区域范围中的冒号都要用英文冒号 :。',
        stageState: { rangeBox: 'A2:D5', showChart: true },
      },
    ],
  },
  {
    id: 'excel_sort',
    category: 'excel',
    label: 'Excel 数据排序（升序 / 降序）',
    summary: '先单击目标排序列中的任意一个单元格，再点击「升序」或「降序」按钮。',
    pitfall: '很多同学直接点「降序」却排错了列，因为当前选中单元格还停在 A1！一定要先点中要排的那一列（如 D3）。',
    frames: [
      {
        title: '第 1 步：先单击要排序的那一列里的单元格',
        actionText: '用鼠标点中需要排序的列（例如总分 D 列的 D3 单元格）。',
        highlightControl: 'cell_D3',
        tip: '不要整表全选，只需点中目标列里面的任意一个数据格即可。',
        stageState: { rangeBox: 'D3', sortedDesc: false },
      },
      {
        title: '第 2 步：点击「升序」或「降序」按钮',
        actionText: '点击上方工具栏的「降序」（从高到低）或「升序」（从低到高），整行数据会自动联动重排。',
        highlightControl: 'btn_sort',
        tip: '排序后检查对应列的数字是否已按要求从大到小（或从小到大）排列。',
        stageState: { rangeBox: 'D3', sortedDesc: true },
      },
    ],
  },
  {
    id: 'excel_filter',
    category: 'excel',
    label: 'Excel 条件筛选',
    summary: '先单击要筛选列中的任意单元格，点「筛选」并输入关键词应用筛选。',
    pitfall: '一定要先选中需要筛选的那一列，再点「筛选」弹窗。',
    frames: [
      {
        title: '第 1 步：点中需要筛选的列，点击「筛选」',
        actionText: '单击目标列（如 B 列）中的一个单元格，然后点击工具栏的「筛选」按钮。',
        highlightControl: 'btn_filter',
        tip: '查看弹窗顶部确认当前正在筛选的是否为目标列。',
        stageState: { rangeBox: 'B3', filtered: false },
      },
      {
        title: '第 2 步：输入关键词并应用筛选',
        actionText: '在弹窗输入筛选关键词，点击「应用筛选」，表格即只显示符合条件的行。',
        highlightControl: 'excel_toolbar',
        tip: '如需恢复全部数据，可再次打开筛选清除条件。',
        stageState: { rangeBox: 'B3', filtered: true },
      },
    ],
  },

  // ================= WEB =================
  {
    id: 'web_file',
    category: 'web',
    label: '网页制作：新建 HTML / CSS 文件',
    summary: '点击文件标签栏的「+ 新建文件」，输入带完整扩展名（如 style.css）的文件名。',
    pitfall: '必须连同扩展名（.html 或 .css）一起输入，不能只写 style！',
    frames: [
      {
        title: '第 1 步：点击「+ 新建文件」',
        actionText: '在代码编辑区上方标签栏，点击「+ 新建文件」按钮。',
        highlightControl: 'btn_new_web_file',
        tip: '先看清当前已有文件标签，避免重复创建。',
        stageState: { activeFile: 'index.html', filesList: ['index.html'] },
      },
      {
        title: '第 2 步：输入含扩展名的完整文件名',
        actionText: '输入完整文件名（如 style.css）并创建，标签栏出现新文件即可切过去写代码。',
        highlightControl: 'web_tabs',
        tip: '注意文件名全部用英文小写字母，不要加空格。',
        stageState: {
          activeFile: 'style.css',
          filesList: ['index.html', 'style.css'],
          codeSnippet: '/* 在此编写 CSS 样式 */',
        },
      },
    ],
  },
  {
    id: 'web_html',
    category: 'web',
    label: '网页制作：编写 HTML 标签与属性',
    summary: '选中 index.html 标签，使用快捷插入按钮或手动写出成对 HTML 标签，并在右侧实时预览效果。',
    pitfall: '① HTML 标签必须成对闭合（如 <h1>标题</h1>）；② 属性值必须使用英文双引号 "..." 包裹。',
    frames: [
      {
        title: '第 1 步：切换到 index.html 并定位到 <body> 内部',
        actionText: '点击顶部文件标签「index.html」，找到 <body> 和 </body> 之间的位置。',
        highlightControl: 'web_tabs',
        tip: '网页可见内容都要写在 <body>...</body> 标签里面。',
        stageState: {
          activeFile: 'index.html',
          filesList: ['index.html', 'style.css'],
          codeSnippet: '<body>\n  <!-- 在这里添加标签 -->\n</body>',
          previewHeading: '',
        },
      },
      {
        title: '第 2 步：用快捷按钮或手写插入 HTML 标签',
        actionText: '可点击工具栏「+ h1」「+ img」等快捷按钮插入模板，再把里面的文字或属性改成题目要求。',
        highlightControl: 'web_quick_btns',
        tip: '插入图片或链接时注意 src="..." / href="..." 引号要用英文双引号。',
        stageState: {
          activeFile: 'index.html',
          filesList: ['index.html', 'style.css'],
          codeSnippet: '<body>\n  <h1>校园科技节</h1>\n</body>',
          previewHeading: '校园科技节',
        },
      },
    ],
  },
  {
    id: 'web_css',
    category: 'web',
    label: '网页制作：编写 CSS 样式规则',
    summary: '在 CSS 文件（或 <style> 内）按「选择器 { 属性: 值; }」规范编写样式，并查看右侧实时预览。',
    pitfall: '大括号 { }、冒号 : 和末尾分号 ; 都必须使用英文半角符号，且别忘了在 HTML 中用 <link> 引入外部 CSS。',
    frames: [
      {
        title: '第 1 步：切换到 CSS 文件（或 HTML 的 <style> 区）',
        actionText: '点击顶部标签切换到 style.css（若题要求内嵌样式，则留在 index.html 的 <style> 标签内）。',
        highlightControl: 'web_tabs',
        tip: '如果样式写在独立 style.css 中，记得确认 index.html 的 <head> 里有引入它的 <link> 标签。',
        stageState: {
          activeFile: 'style.css',
          filesList: ['index.html', 'style.css'],
          codeSnippet: 'h1 {\n  \n}',
          previewHeading: '校园科技节',
          previewStyled: false,
        },
      },
      {
        title: '第 2 步：输入 CSS 属性与分号并预览效果',
        actionText: '写出完整规则如 h1 { color: #1d4ed8; text-align: center; }，右侧预览立即生效。',
        highlightControl: 'web_preview',
        tip: '每条 CSS 属性末尾一定要加上英文分号 ;。',
        stageState: {
          activeFile: 'style.css',
          filesList: ['index.html', 'style.css'],
          codeSnippet: 'h1 {\n  color: #1d4ed8;\n  text-align: center;\n}',
          previewHeading: '校园科技节',
          previewStyled: true,
        },
      },
    ],
  },

  // ================= FILE =================
  {
    id: 'file_create',
    category: 'file',
    label: '文件管理：进入指定目录并新建',
    summary: '先在左侧「目录导航」打开目标父文件夹（核对地址栏路径），再点击「新建文件夹」或「新建文件」。',
    pitfall: '新手最常犯的错：没进入目标文件夹就直接点新建，结果新建到了 D:/ 根目录！务必先看上方地址栏。',
    frames: [
      {
        title: '第 1 步：先进入题目指定的目标文件夹',
        actionText: '在左侧「目录导航」点击目标文件夹，确认上方灰色地址栏路径已经变成题目要求的目录。',
        highlightControl: 'file_tree',
        tip: '地址栏显示当前你在哪个文件夹里，比如 D:/作业资料。',
        stageState: {
          currentPath: 'D:/作业资料',
          filesInDir: [{ name: '素材.txt', kind: 'file' }],
        },
      },
      {
        title: '第 2 步：点击「新建文件夹」或「新建文件」',
        actionText: '在工具栏点击对应的新建按钮，输入题目要求的准确名称（文件需含扩展名）并确认。',
        highlightControl: 'btn_file_new',
        tip: '名称中的英文字母、点号和扩展名都要和题目完全一致。',
        stageState: {
          currentPath: 'D:/作业资料',
          selectedFile: '期末作品',
          filesInDir: [
            { name: '期末作品', kind: 'folder' },
            { name: '素材.txt', kind: 'file' },
          ],
        },
      },
    ],
  },
  {
    id: 'file_move_copy',
    category: 'file',
    label: '文件管理：移动（剪切/粘贴）、复制与重命名',
    summary: '先单击选中原文件 → 点「剪切」或「复制」 → 切换到目标文件夹 → 点「粘贴」。',
    pitfall: '题目要求“移动”文件时，必须用「剪切 + 粘贴」（不要用复制，否则原目录还会留着旧文件）。',
    frames: [
      {
        title: '第 1 步：选中原文件并点击「剪切」（移动）',
        actionText: '在原文件夹单击选中要移动的文件（变成蓝底高亮），点击工具栏「剪切」按钮。',
        highlightControl: 'btn_file_cut',
        tip: '如果是“复制”保留原文件，才点「复制」；如果是“移动”，一定要点「剪切」。',
        stageState: {
          currentPath: 'D:/待整理',
          selectedFile: '成绩表.xlsx',
          filesInDir: [{ name: '成绩表.xlsx', kind: 'file' }],
          clipboardNotice: '已剪切：成绩表.xlsx',
        },
      },
      {
        title: '第 2 步：切换到目标文件夹并点击「粘贴」',
        actionText: '左侧「目录导航」点进目标文件夹，点击工具栏「粘贴」按钮完成移动。',
        highlightControl: 'btn_file_paste',
        tip: '如题目还要求改名，可继续选中该文件点击「重命名」。',
        stageState: {
          currentPath: 'D:/归档/表格',
          selectedFile: '成绩表.xlsx',
          filesInDir: [{ name: '成绩表.xlsx', kind: 'file' }],
        },
      },
    ],
  },
  {
    id: 'file_properties',
    category: 'file',
    label: '文件管理：设置只读与隐藏属性',
    summary: '单击选中目标文件 → 点击「属性」按钮 → 勾选“只读”或“隐藏” → 保存属性。',
    pitfall: '勾选“隐藏”并保存后，如果上方没勾选“显示隐藏项目”，文件会暂时从列表里隐藏不见，属正常现象。',
    frames: [
      {
        title: '第 1 步：选中文件并点击「属性」',
        actionText: '进入文件所在目录，单击选中目标文件，点击工具栏「属性」按钮。',
        highlightControl: 'btn_file_props',
        tip: '请先确保选中了正确的文件（蓝底高亮）。',
        stageState: {
          currentPath: 'D:/作业资料',
          selectedFile: '重要说明.txt',
          filesInDir: [{ name: '重要说明.txt', kind: 'file' }],
          propsModal: false,
        },
      },
      {
        title: '第 2 步：勾选对应属性并点击「保存属性」',
        actionText: '在属性弹窗中勾选题目要求的“只读”或“隐藏”，点击「保存属性」。',
        highlightControl: 'props_modal',
        tip: '保存后文件旁会出现“只读/隐藏”标记（需开启“显示隐藏项目”才可见隐藏文件）。',
        stageState: {
          currentPath: 'D:/作业资料',
          selectedFile: '重要说明.txt',
          filesInDir: [{ name: '重要说明.txt', kind: 'file', badge: '只读' }],
          propsModal: true,
        },
      },
    ],
  },
  {
    id: 'file_shortcut',
    category: 'file',
    label: '文件管理：创建快捷方式',
    summary: '选中源文件点击「创建快捷方式」，若题目指定了存放文件夹或名称，再用剪切/粘贴或重命名处理。',
    pitfall: '快捷方式文件通常带有 .lnk 后缀，创建后注意核对它的存放路径是否符合题目要求。',
    frames: [
      {
        title: '第 1 步：选中源文件并点击「创建快捷方式」',
        actionText: '在文件列表中单击选中源文件，点击上方工具栏「创建快捷方式」。',
        highlightControl: 'btn_file_shortcut',
        tip: '快捷方式只是指向原文件的入口，图标旁会有“快捷方式”标识。',
        stageState: {
          currentPath: 'D:/软件',
          selectedFile: '练习工具.exe',
          filesInDir: [{ name: '练习工具.exe', kind: 'file' }],
        },
      },
      {
        title: '第 2 步：移动或重命名快捷方式（如题目要求）',
        actionText: '若题目要求放到其它文件夹（如桌面），选中生成的 .lnk 文件「剪切」后到目标目录「粘贴」。',
        highlightControl: 'file_list',
        tip: '名称和所在目录都核对一遍，防止放错位置。',
        stageState: {
          currentPath: 'D:/软件',
          selectedFile: '练习工具.exe - 快捷方式.lnk',
          filesInDir: [
            { name: '练习工具.exe', kind: 'file' },
            { name: '练习工具.exe - 快捷方式.lnk', kind: 'shortcut', badge: '快捷方式' },
          ],
        },
      },
    ],
  },

  // ================= PYTHON =================
  {
    id: 'python_io',
    category: 'python',
    label: 'Python 程序设计：输入转换与格式化输出',
    summary: '先用 input() 读取标准输入并转成 int / float，再按题目格式用 print() 输出结果。',
    pitfall: 'input() 读到的永远是字符串！参与数值计算前必须用 int() 或 float() 转换；输入括号与引号均须为英文半角。',
    frames: [
      {
        title: '第 1 步：读取输入并转换数据类型',
        actionText: '用 n = int(input()) 读入整数，或在下方「标准输入」框填好测试数据后再写代码。',
        highlightControl: 'py_editor',
        tip: '如果 input() 里写了中文提示语，可能混入输出文本中导致判分不一致，考试题通常直接写 input()。',
        stageState: {
          pyCode: 'n = int(input())\nscores = [int(input()) for _ in range(n)]',
          pyStdin: '3\n85\n92\n78',
          pyStdout: '',
          pyBadge: '读取输入',
        },
      },
      {
        title: '第 2 步：点击「运行代码」核对输出格式',
        actionText: '使用 print() 输出计算结果（如需保留两位小数可用 f"{avg:.2f}"），点工具栏「运行代码」检查右下方输出。',
        highlightControl: 'btn_py_run',
        tip: '每做完一小段就点一次「运行代码」，确保没有 SyntaxError 或多余空格。',
        stageState: {
          pyCode: 'n = int(input())\nscores = [int(input()) for _ in range(n)]\navg = sum(scores) / n\nprint(f"{avg:.2f}")',
          pyStdin: '3\n85\n92\n78',
          pyStdout: '85.00',
          pyBadge: '运行通过',
        },
      },
    ],
  },
  {
    id: 'python_branch_loop',
    category: 'python',
    label: 'Python 程序设计：分支判断与循环累计',
    summary: '在 if / elif / else 或 for / while 末尾加英文冒号 :，并用 4 个空格保持同级缩进。',
    pitfall: '最常见扣分点：① 忘记在 if / for 行末写英文冒号 :；② 缩进空格数不统一导致 IndentationError；③ 把相等判断 == 误写为 =。',
    frames: [
      {
        title: '第 1 步：写好循环骨架与英文冒号',
        actionText: '用 for i in range(...): 或 for x in nums: 遍历数据，注意行尾冒号和下一行 4 空格缩进（可按 Tab 键）。',
        highlightControl: 'py_editor',
        tip: '编辑区按 Tab 键会自动补齐 4 个空格，避免混用 Tab 和空格报错。',
        stageState: {
          pyCode: 'count = 0\nfor s in [85, 92, 78, 96]:\n    if s >= 90:\n        count += 1\nprint(count)',
          pyStdin: '',
          pyStdout: '',
          pyBadge: '分支与循环',
        },
      },
      {
        title: '第 2 步：运行验证分支边界条件',
        actionText: '点击「运行代码」，重点测试临界值（如刚好等于 90 分是否被计入）。',
        highlightControl: 'py_output',
        tip: '注意区分“大于 >”与“大于等于 >=”，严格对照题干条件。',
        stageState: {
          pyCode: 'count = 0\nfor s in [85, 92, 78, 96]:\n    if s >= 90:\n        count += 1\nprint(count)',
          pyStdin: '',
          pyStdout: '2',
          pyBadge: '输出正确',
        },
      },
    ],
  },
  {
    id: 'python_func_list',
    category: 'python',
    label: 'Python 程序设计：自定义函数与列表处理',
    summary: '用 def 定义题目要求的函数名与参数，计算完成后用 return 返回结果，再对列表进行筛选、排序或统计。',
    pitfall: '题目要求函数“返回结果”时必须写 return，不能只写 print！函数名和参数顺序必须与题干完全一致。',
    frames: [
      {
        title: '第 1 步：使用 def 定义函数并 return 结果',
        actionText: '按题干给定的函数名写出 def func_name(arg):，函数末尾用 return 返回计算值。',
        highlightControl: 'py_editor',
        tip: '也可点击顶部快捷模板按钮（如「def 函数」）快速插入标准骨架。',
        stageState: {
          pyCode: 'def calc_avg(arr):\n    return round(sum(arr) / len(arr), 2)\n\nprint(calc_avg([80, 90, 95]))',
          pyStdin: '',
          pyStdout: '',
          pyBadge: '函数定义',
        },
      },
      {
        title: '第 2 步：用模拟数据调用函数并运行',
        actionText: '在主程序调用函数并打印结果，点「运行代码」确认返回值与列表处理无误。',
        highlightControl: 'btn_py_run',
        tip: '列表常用内置函数：len() 求长度、sum() 求和、max()/min() 求最值、sorted() 排序。',
        stageState: {
          pyCode: 'def calc_avg(arr):\n    return round(sum(arr) / len(arr), 2)\n\nprint(calc_avg([80, 90, 95]))',
          pyStdin: '',
          pyStdout: '88.33',
          pyBadge: '验证通过',
        },
      },
    ],
  },

  // ================= DATABASE / SQL =================
  {
    id: 'sql_select',
    category: 'database',
    label: '数据库查询：SELECT 条件与排序筛选',
    summary: '按 SELECT 字段 FROM 表名 WHERE 条件 ORDER BY 字段 DESC 顺序书写 SQL，点击「执行 SQL」看结果。',
    pitfall: 'SQL 字符串值必须用英文单引号 \'...\' 包裹；多条件用 AND / OR 连接；降序要写 DESC，升序为 ASC。',
    frames: [
      {
        title: '第 1 步：查看左侧数据表结构与字段名',
        actionText: '先在左侧数据表区确认表名（如 books）和准确字段名，不要拼错列名。',
        highlightControl: 'sql_schema',
        tip: 'SELECT * 表示查询全部列；如果题目只要求某些列，请依次列出列名并用英文逗号隔开。',
        stageState: {
          sqlTableName: 'books',
          sqlTableCols: ['id', 'title', 'category', 'score'],
          sqlTableRows: [
            [1, 'Python程序设计', '编程', 94],
            [2, '数据结构基础', '算法', 88],
            [3, '信息系统与社会', '基础', 91],
          ],
          sqlText: 'SELECT title, score FROM books',
          sqlActionNote: '先核对左侧表名与列名',
        },
      },
      {
        title: '第 2 步：补全 WHERE 条件与 ORDER BY 并执行',
        actionText: '加上 WHERE 过滤条件和 ORDER BY ... DESC 排序后，点击「执行 SQL」查看右下角查询结果。',
        highlightControl: 'btn_sql_run',
        tip: '模糊匹配用 LIKE \'%关键词%\'，区间筛选用 BETWEEN ... AND ... 或 >= / <=。',
        stageState: {
          sqlTableName: 'books',
          sqlTableCols: ['id', 'title', 'category', 'score'],
          sqlTableRows: [
            [1, 'Python程序设计', '编程', 94],
            [2, '数据结构基础', '算法', 88],
            [3, '信息系统与社会', '基础', 91],
          ],
          sqlText: 'SELECT title, score FROM books\nWHERE score >= 90\nORDER BY score DESC;',
          sqlResultCols: ['title', 'score'],
          sqlResultRows: [
            ['Python程序设计', 94],
            ['信息系统与社会', 91],
          ],
          sqlActionNote: '查询命中 2 条记录',
        },
      },
    ],
  },
  {
    id: 'sql_aggregate',
    category: 'database',
    label: '数据库查询：聚合统计与 GROUP BY 分组',
    summary: '使用 COUNT(*) / SUM() / AVG() / MAX() 配合 GROUP BY 分组统计，并按题干要求用 AS 取别名。',
    pitfall: '使用 GROUP BY 按某列分组时，SELECT 里通常只能出现分组列和聚合函数；对分组后的汇总结果再过滤要用 HAVING 而不是 WHERE。',
    frames: [
      {
        title: '第 1 步：写好聚合函数与 AS 别名',
        actionText: '用 COUNT(*) 或 AVG(字段) 统计指标，并用 AS 别名 命名输出列（如 AS 借阅次数）。',
        highlightControl: 'sql_editor',
        tip: '如果题目明确给出结果列名（例如 total_count），务必用 AS 保持完全一致。',
        stageState: {
          sqlTableName: 'borrow_records',
          sqlTableCols: ['class_name', 'book_title', 'days'],
          sqlTableRows: [
            ['高一(1)班', '算法导论', 14],
            ['高一(1)班', 'Python入门', 7],
            ['高一(2)班', '网页设计', 10],
          ],
          sqlText: 'SELECT class_name, COUNT(*) AS cnt\nFROM borrow_records\nGROUP BY class_name;',
          sqlActionNote: '按 class_name 分组统计',
        },
      },
      {
        title: '第 2 步：点击「执行 SQL」核对分组统计表',
        actionText: '点击「执行 SQL」，检查结果表中的分组名称与统计数字是否正确。',
        highlightControl: 'sql_result',
        tip: '如需保留小数可写 ROUND(AVG(字段), 2)。',
        stageState: {
          sqlTableName: 'borrow_records',
          sqlTableCols: ['class_name', 'book_title', 'days'],
          sqlTableRows: [
            ['高一(1)班', '算法导论', 14],
            ['高一(1)班', 'Python入门', 7],
            ['高一(2)班', '网页设计', 10],
          ],
          sqlText: 'SELECT class_name, COUNT(*) AS cnt\nFROM borrow_records\nGROUP BY class_name;',
          sqlResultCols: ['class_name', 'cnt'],
          sqlResultRows: [
            ['高一(1)班', 2],
            ['高一(2)班', 1],
          ],
          sqlActionNote: '分组汇总完成',
        },
      },
    ],
  },
  {
    id: 'sql_dml',
    category: 'database',
    label: '数据库操作：INSERT / UPDATE / DELETE 更新',
    summary: '编写插入、修改或删除 SQL 后点击「执行 SQL」，再到左侧切换「当前表快照」核对表内容变化。',
    pitfall: '执行 UPDATE 或 DELETE 时一定要写 WHERE 条件！漏写 WHERE 会把整张表的所有行全部改掉或删光！',
    frames: [
      {
        title: '第 1 步：编写带精确 WHERE 条件的更新/删除语句',
        actionText: '使用 INSERT INTO ... VALUES (...)、UPDATE ... SET ... WHERE ... 或 DELETE FROM ... WHERE ...。',
        highlightControl: 'sql_editor',
        tip: '多条 SQL 语句之间请用英文分号 ; 隔开。',
        stageState: {
          sqlTableName: 'students',
          sqlTableCols: ['id', 'name', 'score'],
          sqlTableRows: [
            [1, '张伟', 82],
            [2, '李娜', 90],
          ],
          sqlText: "UPDATE students SET score = 95\nWHERE name = '张伟';",
          sqlActionNote: '确认 WHERE 条件精准定位到目标行',
        },
      },
      {
        title: '第 2 步：执行并在左侧查看更新后表数据',
        actionText: '点击「执行 SQL」，观察影响行数及左侧数据表更新后的最新行内容。',
        highlightControl: 'sql_schema',
        tip: '系统会自动保留原始初始表快照用于重新验证，不用担心把表改坏，随时可修改 SQL 重试。',
        stageState: {
          sqlTableName: 'students',
          sqlTableCols: ['id', 'name', 'score'],
          sqlTableRows: [
            [1, '张伟', 95],
            [2, '李娜', 90],
          ],
          sqlText: "UPDATE students SET score = 95\nWHERE name = '张伟';",
          sqlActionNote: '已更新 1 行：张伟 score → 95',
        },
      },
    ],
  },
  // ================= GT: SKETCH 3-VIEW =================
  {
    id: 'sketch_3view',
    category: 'sketch3view',
    label: '三视图补全与投影规律（长对正、高平齐、宽相等）',
    summary: '先切换视图与线型（粗实线），再依次单击网格起点和终点完成三视图投影轮廓线。',
    pitfall: '主视图与俯视图必须“长对正”（横向格子数对齐），主视图与左视图“高平齐”，俯视图与左视图“宽相等”！',
    frames: [
      {
        title: '第 1 步：确认线型为「粗实线」并定位对齐点',
        actionText: '在顶部工具栏选中「粗实线（可见轮廓）」，核对主视图台阶高度对应的左视图网格坐标。',
        highlightControl: 'gt_sketch_style',
        tip: '画图前先在脑中把主视图水平投影线向右拉到左视图，竖直投影线向下拉到俯视图。',
        stageState: { sketchShowHidden: false, sketchCenterLine: false },
      },
      {
        title: '第 2 步：逐段单击起点与终点绘制轮廓线',
        actionText: '用鼠标在对应视图的网格交点上先点击起点，再点击终点，依次补齐外轮廓和内部台阶边线。',
        highlightControl: 'gt_sketch_canvas',
        tip: '画错线条可切换「橡皮擦」点击该线段删除，或按 Ctrl+Z 撤销上一步。',
        stageState: { sketchShowHidden: false, sketchCenterLine: true },
      },
      {
        title: '第 3 步：核对尺寸标注与三等规律',
        actionText: '检查主/俯/左三视图轮廓封闭且尺寸标注数字与单位正确。',
        highlightControl: 'gt_sketch_dim',
        tip: '图样中标注的尺寸默认以毫米（mm）为单位，填写纯数值即可，无需重复写单位。',
        stageState: { sketchShowHidden: false, sketchCenterLine: true, sketchDimText: '总长 L = 60' },
      },
    ],
  },
  {
    id: 'sketch_hidden_line',
    category: 'sketch3view',
    label: '不可见轮廓虚线与对称中心线绘制',
    summary: '被前方实体遮挡的通孔或凹槽边缘必须切换为「虚线」，回转体/对称件轴线使用「细点画线」。',
    pitfall: '隐藏通孔或内部槽口错画成粗实线是三视图高频扣分点；画线前务必查看顶部当前激活的线型！',
    frames: [
      {
        title: '第 1 步：切换线型为「虚线（不可见轮廓）」',
        actionText: '单击工具栏中的「虚线」按钮，准备绘制被遮挡的内部贯通槽边界。',
        highlightControl: 'gt_sketch_style',
        tip: '凡是从当前投影方向看过去被挡住的轮廓线，一律画虚线。',
        stageState: { sketchShowHidden: false },
      },
      {
        title: '第 2 步：在对应投影位置绘制虚线与点画线',
        actionText: '在左视图/主视图对应高度位置连接两侧边界画虚线，并用「细点画线」标出圆孔中心轴线。',
        highlightControl: 'gt_sketch_canvas',
        tip: '中心线应略微超出轮廓边界，保证对称位置清晰可读。',
        stageState: { sketchShowHidden: true, sketchCenterLine: true },
      },
    ],
  },
  // ================= GT: CIRCUIT =================
  {
    id: 'circuit_wiring',
    category: 'circuit',
    label: '电子控制电路连线与闭合回路调试',
    summary: '依次单击源引脚与目标引脚完成导线连接，确保构成从 VCC 到 GND 的完整闭合回路，最后通电验证。',
    pitfall: '漏接 GND 接地线、LED 正负极接反或忘记打开电源总开关，都会导致执行器件不动作！',
    frames: [
      {
        title: '第 1 步：逐对单击引脚连接导线',
        actionText: '先单击电源正极 VCC 引脚，再单击限流电阻左端引脚，按电路逻辑依次连至传感器、三极管与 LED。',
        highlightControl: 'gt_circuit_board',
        tip: '需要拆除错连的导线时，在右侧导线列表中点击对应连线的删除按钮即可。',
        stageState: { circuitWired: false, circuitPowered: false, circuitLedOn: false },
      },
      {
        title: '第 2 步：闭合电源开关并通电测试',
        actionText: '确认所有回路节点连通且三极管/继电器控制端接通后，点击顶部「电源总开关」通电。',
        highlightControl: 'gt_circuit_power',
        tip: '观察工作状态栏中的电路导通提示与 LED/蜂鸣器指示灯亮起状态。',
        stageState: { circuitWired: true, circuitPowered: true, circuitLedOn: true },
      },
    ],
  },
  {
    id: 'circuit_sensor_switch',
    category: 'circuit',
    label: '传感器环境参数调节与开关触发验证',
    summary: '拖动光照度或温度滑块模拟环境变化，观察光敏/热敏电阻触发三极管导通及继电器吸合情况。',
    pitfall: '光控路灯应确保在「低照度（天黑）」时导通，温控风扇应在「高于阈值温度」时触发动作。',
    frames: [
      {
        title: '第 1 步：调节光照度/温度测试滑块',
        actionText: '拖动左侧环境参数调节面板中的「环境光照度」或「环境温度」滑块至题目要求区间。',
        highlightControl: 'gt_circuit_env',
        tip: '调整滑块后，电路仿真器会实时重新计算各支路电平与三极管导通状态。',
        stageState: { circuitWired: true, circuitPowered: true, circuitLedOn: false, circuitEnvText: '光照：15 lx（夜间）' },
      },
      {
        title: '第 2 步：确认执行器件（LED/蜂鸣器）动作',
        actionText: '检查负载工作指示是否进入“已导通报警/点亮”状态，确认控制阈值逻辑符合题意。',
        highlightControl: 'gt_circuit_board',
        tip: '若未导通，请重点检查分压电阻串联顺序与开关闭合状态。',
        stageState: { circuitWired: true, circuitPowered: true, circuitLedOn: true, circuitEnvText: '光照：15 lx → 已触发点亮' },
      },
    ],
  },
  // ================= GT: STRUCTURE =================
  {
    id: 'structure_triangle',
    category: 'structure',
    label: '三角形稳定性加固、连接方式与支承面设置',
    summary: '选定材料与结构节点加装斜向拉杆构成三角形，并合理选用刚连接与足够宽度的支承面。',
    pitfall: '四边形框架缺乏对角斜撑极易发生倾倒变形！单靠增大底座而不加斜拉杆仍无法消除结构不稳定。',
    frames: [
      {
        title: '第 1 步：选择杆件材料并依次单击两个节点加装斜撑',
        actionText: '选好「钢材」或「铝合金」材料后，依次单击四边形对角两个节点，添加斜向拉杆形成稳定三角形。',
        highlightControl: 'gt_struct_canvas',
        tip: '三角形具有几何不变性，能显著提高桁架抗压与抗弯能力。',
        stageState: { structHasBrace: false, structJoint: 'hinged', structStable: false },
      },
      {
        title: '第 2 步：切换为「刚连接」并增大支承面宽度',
        actionText: '在参数控制栏将连接方式设为「刚连接」，并将支承面宽度调整至稳固范围后观察受力仿真结果。',
        highlightControl: 'gt_struct_controls',
        tip: '支承面越大、重心越低、连接越可靠，结构整体稳定性越高。',
        stageState: { structHasBrace: true, structJoint: 'rigid', structStable: true },
      },
    ],
  },
  // ================= GT: CONTROL =================
  {
    id: 'control_closed_loop',
    category: 'control',
    label: '开环/闭环控制系统框图设计与反馈通道连接',
    summary: '先选择控制类型（开环或闭环），连上反馈通道后逐槽位指派给定量、比较器、控制器、执行器与检测装置。',
    pitfall: '闭环控制系统必须同时具备「比较器」「检测装置（传感器）」以及闭合的「反馈通道」，三者缺一不可！',
    frames: [
      {
        title: '第 1 步：切换为「闭环控制」并连上反馈通道',
        actionText: '点击顶部的「闭环控制系统」按钮，并开启「连接反馈通道」，展开比较器与检测装置槽位。',
        highlightControl: 'gt_control_mode',
        tip: '只有带反馈回路的系统才能根据输出偏差自动进行纠偏调节。',
        stageState: { controlClosed: true, controlFeedback: true, controlSlotsReady: false },
      },
      {
        title: '第 2 步：在每个框图槽位中选择对应环节组件',
        actionText: '依次在「给定量」「比较器」「控制器」「执行器」「被控对象」「检测装置」「被控量」下拉框选对硬件/信号。',
        highlightControl: 'gt_control_slots',
        tip: '注意区分「执行器」（如水泵/加热器/电机）与「被控对象」（如水箱/室温/小车）。',
        stageState: { controlClosed: true, controlFeedback: true, controlSlotsReady: true },
      },
    ],
  },
  // ================= GT: CRAFT =================
  {
    id: 'craft_metal_order',
    category: 'craft',
    label: '金工/木工工艺流程排序与工量具选配',
    summary: '按“划线→锯割→锉削→钻孔→攻丝/表面处理”标准工序依次添加到流程区，并为每道工序匹配专用工具。',
    pitfall: '金属钻孔前必须先“冲眼”定位防止钻头滑移；攻内螺纹前必须先钻底孔，顺序不可颠倒！',
    frames: [
      {
        title: '第 1 步：按标准加工顺序点击添加工序步骤',
        actionText: '从左侧工序库依次将「划线」「锯割」「锉削」「钻孔」等步骤添加到右侧已排工序列表，必要时用上/下按钮微调。',
        highlightControl: 'gt_craft_steps',
        tip: '遵循“先下料成型、再精修、后打孔连接、最后表面防护”的工艺规律。',
        stageState: { craftSteps: ['1. 划线定位', '2. 锯割下料', '3. 锉削修整', '4. 冲眼钻孔'], craftToolsReady: false },
      },
      {
        title: '第 2 步：匹配工量具并勾选安全操作规范',
        actionText: '为每一步骤下拉选择对应工具（如样冲、台钻、钢锯、锉刀），并勾选安全规范（如戴护目镜、严禁戴手套操作台钻）。',
        highlightControl: 'gt_craft_tools',
        tip: '在台钻上钻孔时严禁戴手套，以免旋转钻头卷入造成伤害！',
        stageState: { craftSteps: ['1. 划线定位', '2. 锯割下料', '3. 锉削修整', '4. 冲眼钻孔'], craftToolsReady: true },
      },
    ],
  },
  {
    id: 'craft_caliper_read',
    category: 'craft',
    label: '游标卡尺精密读数技巧（主尺整数 + 游标对齐格数）',
    summary: '先读出游标零刻线左侧主尺的整毫米数，再找与主尺刻线完全对齐的游标格数乘以分度值（0.02mm）。',
    pitfall: '注意区分 50 分度游标卡尺精度为 0.02mm，不要误把主尺的半厘米刻度当成 1mm 读错！',
    frames: [
      {
        title: '第 1 步：读取主尺整毫米数并对齐游标刻线',
        actionText: '观察游标零刻度线左侧最接近的主尺毫米读数，再找到游标上与主尺对齐的那一条刻线序号。',
        highlightControl: 'gt_craft_caliper',
        tip: '主尺读数 + 游标对齐格数 × 0.02 = 最终读数（保留两位小数，如 24.36）。',
        stageState: { craftCaliperText: '主尺 24 mm + 对齐 18 格 × 0.02 = 24.36 mm' },
      },
    ],
  },
  // ================= MATH2: SPACE VECTOR =================
  {
    id: 'math2_space_vector',
    category: 'space_vector',
    label: '空间向量建系、法向量求取与线面角/二面角',
    summary: '在几何体上选定两两垂直的三棱作为 x/y/z 轴建系，标出关键顶点坐标并求解法向量与空间角。',
    pitfall: '即使你选用了不同于参考答案的原点与坐标轴映射，只要三轴两两垂直且几何体坐标自洽，系统会自动进行刚体变换等效判定给满分！',
    frames: [
      {
        title: '第 1 步：在立体图形上选取正交原点与三轴方向',
        actionText: '点击底面直角顶点设为原点 O，下拉指派 x/y/z 轴对应的棱方向，确认三轴两两垂直提示灯变绿。',
        highlightControl: 'math_sv_basis',
        tip: '正方体/长方体通常选底面左后顶点 D，直棱柱/正四棱锥优先沿底面垂线与高线建系。',
        stageState: {
          mathTitle: 'D-xyz 正交坐标系已建立',
          mathHighlight: '原点 D · x=DA · y=DC · z=DD1',
          mathPoints: ['A(2, 0, 0)', 'B(2, 2, 0)', 'C1(0, 2, 2)'],
          mathStatus: '正交验证通过：三轴两两垂直',
        },
      },
      {
        title: '第 2 步：求解平面法向量并填写空间角结果',
        actionText: '根据 n·AB = 0 与 n·AC = 0 赋特值求出非零法向量，再代入夹角公式填入精确根式或分数（如 sqrt(6)/3）。',
        highlightControl: 'math_sv_angle',
        tip: '注意区分线面角正弦 sinθ = |cos<u,n>| 与异面直线/二面角余弦，根式可用快捷符号栏一键输入 sqrt(...)。',
        stageState: {
          mathTitle: '法向量与空间角精确求解',
          mathFormula: 'n = (1, -1, 1)  ⇒  sinθ = |u·n|/(|u||n|) = sqrt(6)/3',
          mathPoints: ['方向向量 u = (0, 2, 2)', '法向量 n = (1, -1, 1)'],
          mathStatus: '支持任意正交坐标系等效判分',
        },
      },
    ],
  },
  // ================= MATH2: CONIC LAB =================
  {
    id: 'math2_conic_lab',
    category: 'conic_lab',
    label: '圆锥曲线标准方程、焦点落点与联立弦长探究',
    summary: '先在平面直角坐标系标出焦点或顶点，确定 a/b/c 参数与离心率 e，再完成直线联立判别式与弦长计算。',
    pitfall: '椭圆满足 a²=b²+c²（a 最大），双曲线满足 c²=a²+b²（c 最大），抛物线 y²=2px 焦点在 (p/2, 0)，切勿混淆符号！',
    frames: [
      {
        title: '第 1 步：确定几何参数 a/b/c 与标准方程',
        actionText: '选择曲线类型（椭圆/双曲线/抛物线/圆），填写 a, b, c 与离心率 e，并输入标准方程（如 x^2/4 + y^2/3 = 1）。',
        highlightControl: 'math_conic_eq',
        tip: '填写后右侧坐标系会实时绘制曲线轮廓与准线/渐近线，便于核对焦点与长短轴位置。',
        stageState: {
          mathTitle: '椭圆几何性质与标准方程',
          mathFormula: 'x^2/4 + y^2/3 = 1   (a=2, b=sqrt(3), c=1)',
          mathPoints: ['焦点 F1(-1,0), F2(1,0)', '离心率 e = c/a = 1/2'],
          mathStatus: '曲线轨迹与焦点坐标实时联动',
        },
      },
      {
        title: '第 2 步：在坐标系标出焦点/交点并完成弦长验证',
        actionText: '点击网格画布或手动输入添加关键坐标点，在联立栏填写直线斜率 k、判别式 Δ 与弦长 |AB|。',
        highlightControl: 'math_conic_chord',
        tip: '斜率为 k 的直线截圆锥曲线弦长公式为 |AB| = sqrt(1+k^2) * |x1 - x2|。',
        stageState: {
          mathTitle: '直线与圆锥曲线联立弦长',
          mathFormula: 'k = 1, Δ = 48 > 0  ⇒  |AB| = 2*sqrt(6)/7',
          mathPoints: ['F1(-1, 0)', 'F2(1, 0)', 'A(0, sqrt(3))'],
          mathStatus: '韦达定理弦长核验完成',
        },
      },
    ],
  },
  // ================= MATH2: CALCULUS LAB =================
  {
    id: 'math2_calculus_lab',
    category: 'calculus_lab',
    label: '导数切线方程、正负符号表与闭区间极最值',
    summary: '利用导数几何意义拖动探针观察切线斜率变化，求解 f\'(x) 与驻点，填写单调区间符号表并定位极最值。',
    pitfall: '含 ln x 的函数必须先保证定义域 x > 0；单调区间之间请用逗号分隔，切勿写成并集符号 ∪！',
    frames: [
      {
        title: '第 1 步：求导表达式 f\'(x) 并标定切线方程',
        actionText: '拖动函数图像下方的切点滑块观察切线动态斜率，填写 f\'(x) 导数式与切点处的切线方程（如 y = 3x - 2）。',
        highlightControl: 'math_calc_deriv',
        tip: '在点 (x0, f(x0)) 处的切线斜率 k = f\'(x0)，方程写为 y = kx + b 形式即可。',
        stageState: {
          mathTitle: '导数几何意义与切线方程',
          mathFormula: 'f(x) = x^3 - 3x  ⇒  f\'(x) = 3x^2 - 3',
          mathPoints: ['驻点: -1, 1', 'x=2 处切线: y = 9x - 10'],
          mathStatus: '实时切线斜率 k 与驻点标注',
        },
      },
      {
        title: '第 2 步：填写各子区间导数正负符号表与最值',
        actionText: '依次点选每个区间的 f\'(x) 正负（+/-）、函数升降趋势（↗/↘）及极值类型，再填写闭区间最大值与最小值。',
        highlightControl: 'math_calc_table',
        tip: '闭区间最值务必将区间内极值与左右端点 f(a)、f(b) 一并比较！',
        stageState: {
          mathTitle: '单调性与极值符号表',
          mathSignRows: [
            { interval: '(-∞, -1)', sign: '+', mono: '↗ 递增 · 极大值 2' },
            { interval: '(-1, 1)', sign: '-', mono: '↘ 递减 · 极小值 -2' },
            { interval: '(1, +∞)', sign: '+', mono: '↗ 递增' },
          ],
          mathStatus: '闭区间 [-2, 3] 最大值 18，最小值 -2',
        },
      },
    ],
  },
  // ================= MATH2: SEQUENCE LAB =================
  {
    id: 'math2_sequence_lab',
    category: 'sequence_lab',
    label: '数列前4项试算、递推构造通项与裂项/错位求和',
    summary: '先算出前 4 项验证一阶差与比值规律，再选择恰当的通项求法与求和方法，系统自动带入 n=1..4 实时验算。',
    pitfall: '利用 S_n 与 a_n 关系或累加/累乘求通项后，必须检验 n=1 时公式是否成立！',
    frames: [
      {
        title: '第 1 步：代入递推公式试算前 4 项 a1~a4',
        actionText: '依次填入 a1、a2、a3、a4，观察下方系统自动计算的一阶差 (a_{n+1}-a_n) 与比值规律。',
        highlightControl: 'math_seq_terms',
        tip: '若一阶差成等比或相邻项存在线性关系 a_{n+1}=p·a_n+q，可优先选择“构造辅助等比”。',
        stageState: {
          mathTitle: '前 4 项规律与差比特征探测',
          mathTerms: ['a1 = 2', 'a2 = 5', 'a3 = 11', 'a4 = 23'],
          mathFormula: 'a_{n+1} = 2a_n + 1  ⇒  构造 a_{n+1} + 1 = 2(a_n + 1)',
          mathStatus: '一阶差：3, 6, 12（公比为 2）',
        },
      },
      {
        title: '第 2 步：选定转化策略并推导通项 a_n 与前 n 项和 S_n',
        actionText: '选择递推求通项方法与求和策略（如裂项相消/错位相减），输入以 n 为自变量的通项与求和表达式。',
        highlightControl: 'math_seq_expr',
        tip: '输入 3*2^(n-1) - 1 后，下方会自动对照你填的 a1~a4 与 S1~S3，一致即说明表达式无误！',
        stageState: {
          mathTitle: '通项与前 n 项和代入验算',
          mathFormula: 'a_n = 3*2^(n-1) - 1   |   S_n = 3*2^n - n - 3',
          mathTerms: ['n=1 ⇒ a1=2, S1=2 ✓', 'n=2 ⇒ a2=5, S2=7 ✓'],
          mathStatus: '通项及前 n 项和核验通过',
        },
      },
    ],
  },
  // ================= MATH2: PROB & STAT LAB =================
  {
    id: 'math2_prob_stat_lab',
    category: 'prob_stat_lab',
    label: '离散分布列期望方差、线性回归与 χ² 独立性检验',
    summary: '在分布列模式核对 ∑P_i=1 并求 E(X)、D(X)；在统计模式求样本均值、最小二乘回归方程及 2×2 列联表 χ² 检验。',
    pitfall: '分布列概率可用分数（如 3/10）保证精确；回归直线必过样本中心点 (x̄, ȳ)，务必先核对均值后再算 â = ȳ - b̂x̄！',
    frames: [
      {
        title: '第 1 步：补全离散分布列并验证概率归一 ∑P_i=1',
        actionText: '在分布列表填入各取值对应概率（支持分数 3/10），确认顶部归一化指示灯显示 ∑P_i = 1，再计算期望 E(X) 与方差 D(X)。',
        highlightControl: 'math_prob_dist',
        tip: '超几何分布注意不放回抽样组合数 C(M,k)C(N-M,n-k)/C(N,n)；二项分布直接用 E(X)=np。',
        stageState: {
          mathTitle: '离散型随机变量分布列实验',
          mathPoints: ['X=0: P=3/10', 'X=1: P=6/10', 'X=2: P=1/10'],
          mathFormula: 'E(X) = 4/5 = 0.8   |   D(X) = 9/25 = 0.36',
          mathStatus: '归一化检测：∑P_i = 1.000 ✓',
        },
      },
      {
        title: '第 2 步：求解最小二乘回归方程或 2×2 列联表 χ² 检验',
        actionText: '填写样本均值 x̄/ȳ 与斜率 b̂、截距 â 及回归方程 ŷ=b̂x+â（观察散点图实时拟合线），或输入 χ² 值并选择独立性结论。',
        highlightControl: 'math_prob_reg',
        tip: '若 χ² ≥ 6.635，则在犯错误概率不超过 0.01（99%把握）的前提下认为两分类变量有关联。',
        stageState: {
          mathTitle: '线性回归与 2×2 独立性检验',
          mathFormula: 'x̄ = 3, ȳ = 7  ⇒  ŷ = 1.8x + 1.6  |  x=6 时 ŷ=12.4',
          mathPoints: ['散点与拟合线自动叠加', 'χ² 与临界值比对判定关联性'],
          mathStatus: '经验回归直线恒过样本中心点 (3, 7)',
        },
      },
    ],
  },
];

interface Props {
  topicId?: string;
  questionType?: QuestionType;
  stepNumber?: number;
  questionTitle?: string;
  stepInstruction?: string;
  concreteSteps?: string[];
  pitfallTip?: string;
  allowTopicSwitch?: boolean;
  onSelectTopic?: (topicId: string) => void;
}

const CATEGORY_META: Array<{
  id: QuestionType;
  subject: SubjectId;
  label: string;
  icon: typeof FileText;
}> = [
  { id: 'word', subject: 'it', label: 'Word 文字处理', icon: FileText },
  { id: 'excel', subject: 'it', label: 'Excel 电子表格', icon: FileSpreadsheet },
  { id: 'web', subject: 'it', label: '网页制作 (HTML/CSS)', icon: FileCode2 },
  { id: 'file', subject: 'it', label: '文件与文件夹管理', icon: FolderOpen },
  { id: 'python', subject: 'it', label: 'Python 程序设计', icon: Terminal },
  { id: 'database', subject: 'it', label: '数据库与 SQL 查询', icon: Database },
  { id: 'sketch3view', subject: 'gt', label: '三视图与技术草图', icon: DraftingCompass },
  { id: 'circuit', subject: 'gt', label: '电子控制电路调试', icon: Cpu },
  { id: 'structure', subject: 'gt', label: '结构设计与受力测试', icon: Triangle },
  { id: 'control', subject: 'gt', label: '控制系统框图设计', icon: GitBranch },
  { id: 'craft', subject: 'gt', label: '金工/木工工艺流程', icon: Wrench },
  { id: 'space_vector', subject: 'math2', label: '空间向量与立体几何建系', icon: Compass },
  { id: 'conic_lab', subject: 'math2', label: '直线、圆与圆锥曲线探究', icon: Orbit },
  { id: 'calculus_lab', subject: 'math2', label: '导数单调性与极值分析', icon: TrendingUp },
  { id: 'sequence_lab', subject: 'math2', label: '数列递推与求和推演', icon: ListOrdered },
  { id: 'prob_stat_lab', subject: 'math2', label: '概率分布与回归统计实验', icon: BarChart3 },
];

const SKETCH_VIEW_CN: Record<'front' | 'top' | 'left', string> = {
  front: '主视图（长 × 高）',
  top: '俯视图（长 × 宽）',
  left: '左视图（宽 × 高）',
};

const SKETCH_STYLE_CN: Record<'solid' | 'dashed' | 'center' | 'erase', string> = {
  solid: '粗实线（可见轮廓）',
  dashed: '虚线（不可见轮廓）',
  center: '细点画线（对称轴线）',
  erase: '橡皮擦',
};

function buildFocusedStepTopic(
  baseTopic: GuideTopicConfig,
  opts: {
    questionType?: QuestionType;
    stepNumber?: number;
    stepInstruction: string;
    concreteSteps?: string[];
    pitfallTip?: string;
  }
): GuideTopicConfig {
  const stepNo = opts.stepNumber || 1;
  const instr = opts.stepInstruction.trim();
  const joined = `${instr}\n${(opts.concreteSteps || []).join('\n')}`;
  const cat = opts.questionType || baseTopic.category;
  const pitfall = opts.pitfallTip || baseTopic.pitfall;
  const cleanStepHints = (opts.concreteSteps || [])
    .map((s) => s.replace(/^题目专属提示：/, '').trim())
    .filter(Boolean);

  // ===== 1. GT: SKETCH 3-VIEW =====
  if (cat === 'sketch3view') {
    const isDimStep =
      /尺寸标注|填写.*总长|填写.*总高|填写.*总宽|填入.*尺寸|总长\s*L|总宽|总高/.test(instr) &&
      !/\([0-9]+,[0-9]+\)-\([0-9]+,[0-9]+\)/.test(joined);
    const isEraseStep = /橡皮|删除多余|擦除|不要画|多余.*线/.test(joined);

    const view: 'front' | 'left' | 'top' = /俯视图/.test(joined)
      ? 'top'
      : /左视图/.test(joined)
        ? 'left'
        : 'front';

    const style: 'solid' | 'dashed' | 'center' | 'erase' = isEraseStep
      ? 'erase'
      : /虚线/.test(joined)
        ? 'dashed'
        : /点画线|中心线|对称轴/.test(joined)
          ? 'center'
          : 'solid';

    const coordPairMatch = joined.match(
      /\((\d+)\s*,\s*(\d+)\)\s*[-—~至到]+\s*\((\d+)\s*,\s*(\d+)\)/
    );
    const twoPointsMatch = joined.match(
      /起点[^(]*\((\d+)\s*,\s*(\d+)\)[^()]*终点[^(]*\((\d+)\s*,\s*(\d+)\)/
    );
    const anyPoints = [...joined.matchAll(/\((\d+)\s*,\s*(\d+)\)/g)];

    let coords = { x1: 2, y1: 1, x2: 2, y2: 5 };
    if (coordPairMatch) {
      coords = {
        x1: Number(coordPairMatch[1]),
        y1: Number(coordPairMatch[2]),
        x2: Number(coordPairMatch[3]),
        y2: Number(coordPairMatch[4]),
      };
    } else if (twoPointsMatch) {
      coords = {
        x1: Number(twoPointsMatch[1]),
        y1: Number(twoPointsMatch[2]),
        x2: Number(twoPointsMatch[3]),
        y2: Number(twoPointsMatch[4]),
      };
    } else if (anyPoints.length >= 2) {
      coords = {
        x1: Number(anyPoints[0][1]),
        y1: Number(anyPoints[0][2]),
        x2: Number(anyPoints[1][1]),
        y2: Number(anyPoints[1][2]),
      };
    }

    const viewTitle = SKETCH_VIEW_CN[view];
    const styleTitle = SKETCH_STYLE_CN[style];

    if (isDimStep) {
      const dimLabelMatch = instr.match(/(总长[^，。,]*|总高[^，。,]*|总宽[^，。,]*|[^\s，。,]*\([mM]{2}\))/);
      const dimLabel = dimLabelMatch ? dimLabelMatch[1] : '总长 L (mm)';
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：填写三视图尺寸标注`,
        summary: '本演示只针对当前步骤：先在对应视图确认尺寸跨度，再在右下角输入纯数值。',
        pitfall,
        frames: [
          {
            title: '动作 1：在对应视图中核对尺寸跨度',
            actionText:
              cleanStepHints[0] ||
              `先看清「${viewTitle}」的标注要求，对照题目给出的几何长度数值。`,
            highlightControl: 'gt_sketch_canvas',
            tip: '主视图反映长和高，俯视图反映长和宽，左视图反映高和宽。',
            stageState: {
              sketchTargetView: view,
              sketchStageAction: 'select_tool',
              sketchTargetDimLabel: dimLabel,
            },
          },
          {
            title: '动作 2：在右下角「尺寸标注与已画图线清单」输入纯数值',
            actionText:
              cleanStepHints[1] ||
              `找到右下角「${dimLabel}」输入框，直接填写数字（默认单位 mm，不要多打字母）。`,
            highlightControl: 'gt_sketch_dim',
            tip: '填写完数字即自动保存，点击左侧「完成并检查」即可验证。',
            stageState: {
              sketchTargetView: 'dim',
              sketchStageAction: 'fill_dim',
              sketchTargetDimLabel: dimLabel,
            },
          },
        ],
      };
    }

    if (isEraseStep) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：删除「${viewTitle}」多余线段`,
        summary: `本演示只针对当前步骤：切换工具栏「橡皮擦」，点击删除 (${coords.x1},${coords.y1})-(${coords.x2},${coords.y2})。`,
        pitfall,
        frames: [
          {
            title: '动作 1：在顶部工具栏点击「橡皮擦」按钮',
            actionText: '点击工具栏第二个「橡皮擦」按钮（变为高亮选中状态）。',
            highlightControl: 'gt_sketch_style',
            tip: '也可以在右下角「已画图线清单」点击对应线段右侧的删除按钮。',
            stageState: {
              sketchTargetView: view,
              sketchTargetStyle: 'erase',
              sketchTargetCoords: coords,
              sketchStageAction: 'select_tool',
            },
          },
          {
            title: `动作 2：在「${viewTitle}」点击多余蓝线移除`,
            actionText: `在「${viewTitle}」网格找到 (${coords.x1},${coords.y1})-(${coords.x2},${coords.y2}) 线段并点击擦除。`,
            highlightControl: 'gt_sketch_canvas',
            tip: '灰色的题目已知原图线不会被误删，只能删除您自己后画的蓝线。',
            stageState: {
              sketchTargetView: view,
              sketchTargetStyle: 'erase',
              sketchTargetCoords: coords,
              sketchStageAction: 'erase_line',
            },
          },
        ],
      };
    }

    return {
      ...baseTopic,
      id: `${baseTopic.id}_step_${stepNo}`,
      label: `第 ${stepNo} 步专场演示：在「${viewTitle}」补画${styleTitle.replace(/（.*）/, '')}`,
      summary: `只针对本步操作：选线型「${styleTitle}」→ 在「${viewTitle}」点起点 (${coords.x1},${coords.y1}) → 点终点 (${coords.x2},${coords.y2})。`,
      pitfall,
      frames: [
        {
          title: `动作 1：在上方工具栏选中「${styleTitle}」`,
          actionText: `保持「画线工具」开启，点击顶部按钮选中「${styleTitle}」。`,
          highlightControl: 'gt_sketch_style',
          tip: cleanStepHints[2] || '画线前务必先确认顶部线型高亮按钮是否为题目要求的实线/虚线。',
          stageState: {
            sketchTargetView: view,
            sketchTargetStyle: style,
            sketchTargetCoords: coords,
            sketchStageAction: 'select_tool',
            sketchShowHidden: style === 'dashed',
            sketchCenterLine: style === 'center',
          },
        },
        {
          title: `动作 2：在「${viewTitle}」依次点击 (${coords.x1},${coords.y1}) 和 (${coords.x2},${coords.y2})`,
          actionText: `找到「${viewTitle}」网格，先点网格交叉点 (${coords.x1},${coords.y1}) 作为起点，再点 (${coords.x2},${coords.y2}) 完成连线。`,
          highlightControl: 'gt_sketch_canvas',
          tip: '如果画歪了，点左上角「撤销」或切换「橡皮擦」即可重画。',
          stageState: {
            sketchTargetView: view,
            sketchTargetStyle: style,
            sketchTargetCoords: coords,
            sketchStageAction: 'draw_line',
            sketchShowHidden: style === 'dashed',
            sketchCenterLine: style === 'center',
          },
        },
      ],
    };
  }

  // ===== 2. GT: CIRCUIT =====
  if (cat === 'circuit') {
    const pinMatches = [...joined.matchAll(/([a-zA-Z][a-zA-Z0-9_]*\.[a-zA-Z0-9_]+)/g)].map(
      (m) => m[1]
    );
    const isPowerStep = /总开关|闭合.*开关|通电|测试/.test(instr) && pinMatches.length < 2;
    const isEnvStep = /光照|温度|环境|滑块|模拟/.test(instr) && pinMatches.length < 2;
    const isParamStep = /阈值|参数|电阻|开关.*闭合|开关.*断开/.test(instr) && pinMatches.length < 2;

    if (pinMatches.length >= 2) {
      const p1 = pinMatches[0];
      const p2 = pinMatches[1];
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：连接导线 ${p1} → ${p2}`,
        summary: `只针对本步连线：先点击起点引脚「${p1}」，再点击终点引脚「${p2}」即可拉出导线。`,
        pitfall,
        frames: [
          {
            title: `动作 1：在电路板上点击起点引脚「${p1}」`,
            actionText: `在右侧电路图找到器件旁的圆点引脚「${p1}」并单击（变为高亮待连接状态）。`,
            highlightControl: 'gt_circuit_board',
            tip: '必须点中元件外侧的圆点引脚，不能只点元件方块中间。',
            stageState: {
              circuitFocusMode: 'wire',
              circuitTargetPins: [p1, p2],
              circuitStepAction: 'click_pin_1',
              circuitWired: false,
            },
          },
          {
            title: `动作 2：再点击终点引脚「${p2}」完成连线`,
            actionText: `接着单击目标引脚「${p2}」，系统自动生成一条蓝色导线将两引脚连在一起。`,
            highlightControl: 'gt_circuit_board',
            tip: '若连错导线，可在右侧导线列表点击删除图标重连。',
            stageState: {
              circuitFocusMode: 'wire',
              circuitTargetPins: [p1, p2],
              circuitStepAction: 'click_pin_2',
              circuitWired: true,
            },
          },
        ],
      };
    }

    if (isPowerStep) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：开启电源总开关测试回路`,
        summary: '只针对本步操作：点击实验台左上角「电源总开关」通电，观察负载状态。',
        pitfall,
        frames: [
          {
            title: '动作 1：点击顶部「电源总开关」按钮通电',
            actionText: cleanStepHints[0] || '在试验台顶部工具栏点击「电源总开关：已断开」切换为已通电。',
            highlightControl: 'gt_circuit_power',
            tip: '通电后按钮会变成青绿色「电源总开关：已通电」。',
            stageState: {
              circuitFocusMode: 'power',
              circuitStepAction: 'toggle_power',
              circuitWired: true,
              circuitPowered: false,
              circuitLedOn: false,
            },
          },
          {
            title: '动作 2：核对电路工作状态提示与负载输出',
            actionText: cleanStepHints[2] || '观察下方状态栏和 LED/蜂鸣器图标，确认负载按控制逻辑正常动作。',
            highlightControl: 'gt_circuit_board',
            tip: '如未导通，检查回路是否完整连回 GND 接地端。',
            stageState: {
              circuitFocusMode: 'power',
              circuitStepAction: 'toggle_power',
              circuitWired: true,
              circuitPowered: true,
              circuitLedOn: true,
            },
          },
        ],
      };
    }

    if (isEnvStep || isParamStep) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：${isParamStep ? '调节元件参数/开关' : '调节环境测试滑块'}`,
        summary: '只针对本步操作：按题目要求调整右侧参数数值或环境滑块。',
        pitfall,
        frames: [
          {
            title: isParamStep ? '动作 1：在元件参数调节区找到目标器件' : '动作 1：在左侧找到环境仿真滑块',
            actionText: cleanStepHints[0] || instr,
            highlightControl: 'gt_circuit_env',
            tip: '请仔细核对题目给出的阈值数值或光照/温度测试值。',
            stageState: {
              circuitFocusMode: isParamStep ? 'param' : 'env',
              circuitStepAction: isParamStep ? 'set_param' : 'adjust_env',
              circuitWired: true,
              circuitPowered: true,
              circuitLedOn: false,
              circuitEnvText: instr.slice(0, 28),
            },
          },
          {
            title: '动作 2：设置目标数值并观察执行器响应',
            actionText: cleanStepHints[1] || '拖动滑块或填入数值后，确认输出负载达到题目要求的触发状态。',
            highlightControl: 'gt_circuit_board',
            tip: '调整后若总电源未打开，记得点顶部「电源总开关」通电。',
            stageState: {
              circuitFocusMode: isParamStep ? 'param' : 'env',
              circuitStepAction: isParamStep ? 'set_param' : 'adjust_env',
              circuitWired: true,
              circuitPowered: true,
              circuitLedOn: true,
              circuitEnvText: '参数已按题设调整并生效',
            },
          },
        ],
      };
    }
  }

  // ===== 3. GT: STRUCTURE =====
  if (cat === 'structure') {
    const isJointOrWidth = /连接方式|刚连接|铰连接|支撑.*宽|底座/.test(instr);
    const isLoadTest = /测试载荷|施加.*载荷|安全系数/.test(instr);
    const nodePair = joined.match(/([A-H])\s*[与和、,，\-—]+\s*([A-H])/);
    const targetNodes: [string, string] = nodePair ? [nodePair[1], nodePair[2]] : ['A', 'C'];
    const matLabel = /钢材/.test(joined) ? '钢材' : /铝合金/.test(joined) ? '铝合金' : /木材/.test(joined) ? '木材' : '钢材';

    if (isJointOrWidth) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：调整连接方式与底座支撑宽度`,
        summary: '只针对本步操作：在右侧「连接方式、支承面与强度指标」面板设置连接与宽度。',
        pitfall,
        frames: [
          {
            title: '动作 1：选择「节点连接方式」（刚连接 / 铰连接）',
            actionText: cleanStepHints[0] || '在右侧面板点击对应的连接方式按钮（例如「刚连接（固定）」）。',
            highlightControl: 'gt_struct_controls',
            tip: '刚连接能限制节点相对转动，比铰连接刚度更高。',
            stageState: {
              structFocusMode: 'joint_width',
              structHasBrace: true,
              structJoint: /铰连接/.test(instr) ? 'hinged' : 'rigid',
              structStable: false,
            },
          },
          {
            title: '动作 2：拖动「底座支撑宽度」滑块至达标范围',
            actionText: cleanStepHints[1] || '向右拖动「底座支撑宽度」滑块，使支撑面宽度满足题目最小值要求。',
            highlightControl: 'gt_struct_controls',
            tip: '增大底座支撑面宽度可以直接提高结构抗倾倒稳定性。',
            stageState: {
              structFocusMode: 'joint_width',
              structHasBrace: true,
              structJoint: /铰连接/.test(instr) ? 'hinged' : 'rigid',
              structStable: true,
            },
          },
        ],
      };
    }

    if (isLoadTest) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：施加测试载荷验证安全系数`,
        summary: '只针对本步操作：点击右上角「施加测试载荷」，核对安全系数是否 ≥ 1.0。',
        pitfall,
        frames: [
          {
            title: '动作 1：点击顶部右上角「施加测试载荷」按钮',
            actionText: '点击工具栏蓝色「施加测试载荷」按钮，开始受力测试。',
            highlightControl: 'gt_struct_controls',
            tip: '如果安全系数低于 1.0，需加装斜撑或换用更高强度的钢材。',
            stageState: {
              structFocusMode: 'load_test',
              structHasBrace: true,
              structJoint: 'rigid',
              structStable: false,
            },
          },
          {
            title: '动作 2：确认安全系数 ≥ 1.0 且状态提示通过',
            actionText: '查看右侧「安全系数」读数变绿且状态条显示结构稳定。',
            highlightControl: 'gt_struct_canvas',
            tip: '形成封闭三角形网格是桁架抗压不失稳的关键。',
            stageState: {
              structFocusMode: 'load_test',
              structHasBrace: true,
              structJoint: 'rigid',
              structStable: true,
            },
          },
        ],
      };
    }

    return {
      ...baseTopic,
      id: `${baseTopic.id}_step_${stepNo}`,
      label: `第 ${stepNo} 步专场演示：选用${matLabel}并在节点 ${targetNodes[0]}—${targetNodes[1]} 加装杆件`,
      summary: `只针对本步操作：顶部选「${matLabel}」→ 依次点击节点 ${targetNodes[0]} 与节点 ${targetNodes[1]} 连出斜撑。`,
      pitfall,
      frames: [
        {
          title: `动作 1：顶部工具栏选择材料「${matLabel}」`,
          actionText: `在顶部材料栏点击「${matLabel}」按钮，再在结构图上点击节点 ${targetNodes[0]}。`,
          highlightControl: 'gt_struct_canvas',
          tip: '点击第一个节点后，该节点会变成蓝色高亮提示等待选择终点。',
          stageState: {
            structFocusMode: 'material_brace',
            structTargetNodes: targetNodes,
            structMaterialLabel: matLabel,
            structHasBrace: false,
            structStable: false,
          },
        },
        {
          title: `动作 2：点击节点 ${targetNodes[1]} 连出斜撑组成三角形`,
          actionText: `再点击节点 ${targetNodes[1]}，即可加装 ${targetNodes[0]}—${targetNodes[1]} 杆件构成稳定三角形。`,
          highlightControl: 'gt_struct_canvas',
          tip: '加错杆件可点击杆件或右侧列表的删除图标移除。',
          stageState: {
            structFocusMode: 'material_brace',
            structTargetNodes: targetNodes,
            structMaterialLabel: matLabel,
            structHasBrace: true,
            structStable: true,
          },
        },
      ],
    };
  }

  // ===== 4. GT: CONTROL =====
  if (cat === 'control') {
    const isModeStep = /开环|闭环|控制类型|判断/.test(instr) && !/方框|下拉|槽位|选择.*为/.test(instr);
    const isFeedbackStep = /反馈通道|反馈连线|勾选.*反馈/.test(instr);
    const slotMatch = instr.match(/(给定量|比较器|控制器|执行器|被控对象|检测装置|被控量)/);
    const targetSlot = slotMatch ? slotMatch[1] : '控制器';
    const isClosed = /闭环/.test(instr) || !/开环/.test(instr);

    if (isModeStep || isFeedbackStep) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：${isFeedbackStep ? '连接检测反馈通道' : `切换为「${isClosed ? '闭环' : '开环'}控制系统」`}`,
        summary: '只针对本步操作：在顶部控制栏切换控制类型或勾选反馈通道。',
        pitfall,
        frames: [
          {
            title: `动作 1：在顶部点击「${isClosed ? '闭环控制系统（带反馈）' : '开环控制系统'}」`,
            actionText: cleanStepHints[0] || `点击上方按钮选择「${isClosed ? '闭环控制系统（带反馈）' : '开环控制系统'}」。`,
            highlightControl: 'gt_control_mode',
            tip: '闭环控制系统才会展开「比较器」和「检测装置」槽位。',
            stageState: {
              controlFocusMode: isFeedbackStep ? 'feedback' : 'mode',
              controlClosed: isClosed,
              controlFeedback: false,
              controlSlotsReady: false,
            },
          },
          {
            title: isClosed ? '动作 2：勾选「连接检测反馈通道」' : '动作 2：核对开环控制无反馈结构',
            actionText: isClosed
              ? '勾选右侧「连接检测反馈通道（输出端 → 比较器）」，确认下方出现反馈回线。'
              : '确认当前为开环控制（单向前向通道，无反馈回路）。',
            highlightControl: 'gt_control_mode',
            tip: '输出量需要被检测并反过来参与纠偏调整时，必须勾选反馈通道。',
            stageState: {
              controlFocusMode: isFeedbackStep ? 'feedback' : 'mode',
              controlClosed: isClosed,
              controlFeedback: isClosed,
              controlSlotsReady: false,
            },
          },
        ],
      };
    }

    return {
      ...baseTopic,
      id: `${baseTopic.id}_step_${stepNo}`,
      label: `第 ${stepNo} 步专场演示：配置「${targetSlot}」方框组件`,
      summary: `只针对本步操作：在框图中找到「${targetSlot}」下拉框，选定题目对应的设备或信号。`,
      pitfall,
      frames: [
        {
          title: `动作 1：在控制框图中定位「${targetSlot}」方框`,
          actionText: `在中央方框图中找到标题为「${targetSlot}」的白色方框。`,
          highlightControl: 'gt_control_slots',
          tip: cleanStepHints[1] || '注意理清从左到右信号流向：给定量 → 比较器 → 控制器 → 执行器 → 被控对象 → 被控量。',
          stageState: {
            controlFocusMode: 'slot',
            controlTargetSlot: targetSlot,
            controlClosed: targetSlot === '比较器' || targetSlot === '检测装置' ? true : isClosed,
            controlFeedback: targetSlot === '比较器' || targetSlot === '检测装置',
            controlSlotsReady: false,
          },
        },
        {
          title: `动作 2：点击「${targetSlot}」下拉菜单选定对应项`,
          actionText: cleanStepHints[0] || `打开「${targetSlot}」下拉列表，选择符合题干描述的硬件或物理量。`,
          highlightControl: 'gt_control_slots',
          tip: '决策控制板/MCU 是「控制器」；真正做功动作的电机/阀门/加热棒是「执行器」。',
          stageState: {
            controlFocusMode: 'slot',
            controlTargetSlot: targetSlot,
            controlClosed: targetSlot === '比较器' || targetSlot === '检测装置' ? true : isClosed,
            controlFeedback: targetSlot === '比较器' || targetSlot === '检测装置',
            controlSlotsReady: true,
          },
        },
      ],
    };
  }

  // ===== 5. GT: CRAFT =====
  if (cat === 'craft') {
    const isCaliper = /游标卡尺|读数|测量值/.test(joined);
    const isSafety = /安全|规范|护目镜|手套/.test(instr);
    const isTool = /工具|量具|选配/.test(instr) && !/排序|顺序/.test(instr);

    if (isCaliper) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：游标卡尺读数与填数`,
        summary: '只针对本步操作：读主尺整数毫米数 + 游标对齐格数 × 精度，再填入读数框。',
        pitfall,
        frames: [
          {
            title: '动作 1：读取游标零刻度线左侧的主尺整数（mm）',
            actionText: cleanStepHints[0] || '先看清游标零刻线左边最近一条主尺毫米刻度读数。',
            highlightControl: 'gt_craft_caliper',
            tip: '不要误把游标尺的最左边缘当成零刻度线！',
            stageState: {
              craftFocusMode: 'caliper',
              craftCaliperText: '步骤① 主尺读数 24 mm',
            },
          },
          {
            title: '动作 2：对齐游标格数乘精度并填入总读数',
            actionText: cleanStepHints[2] || '数出对齐的那一条游标格数 × 分度值后与主尺相加，填入「测量读数 (mm)」。',
            highlightControl: 'gt_craft_caliper',
            tip: '例如 24 mm + 18 × 0.02 mm = 24.36 mm（按要求保留两位小数）。',
            stageState: {
              craftFocusMode: 'caliper',
              craftCaliperText: '主尺 24 mm + 18 × 0.02 = 24.36 mm',
            },
          },
        ],
      };
    }

    if (isSafety) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：勾选加工安全操作规范`,
        summary: '只针对本步操作：滚动到最下方「加工安全操作规范」区，勾选正确条款并排除违规项。',
        pitfall,
        frames: [
          {
            title: '动作 1：定位到底部「加工安全操作规范」多选区',
            actionText: cleanStepHints[0] || '查看下方安全守则列表，识别正确安全操作与危险违规选项。',
            highlightControl: 'gt_craft_tools',
            tip: '操作台钻时严禁戴手套，必须佩戴护目镜！',
            stageState: {
              craftFocusMode: 'safety',
              craftToolsReady: false,
            },
          },
          {
            title: '动作 2：勾选所有安全规范条目',
            actionText: cleanStepHints[1] || '逐一勾选符合规范的选项，确保危险错误选项处于未勾选状态。',
            highlightControl: 'gt_craft_tools',
            tip: '勾选后卡片边框变为蓝色高亮。',
            stageState: {
              craftFocusMode: 'safety',
              craftToolsReady: true,
            },
          },
        ],
      };
    }

    if (isTool) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：为工序选配对应工量具`,
        summary: '只针对本步操作：在右侧「加工工艺流程图」卡片下拉框选对工量具。',
        pitfall,
        frames: [
          {
            title: '动作 1：在已排工序列表找到目标工序卡片',
            actionText: cleanStepHints[0] || '在右侧「2. 加工工艺流程图」中找到题目指定的那道工序。',
            highlightControl: 'gt_craft_tools',
            tip: '如果还没把该工序加进来，先从左侧工序池点击添加。',
            stageState: {
              craftFocusMode: 'tool',
              craftToolsReady: false,
            },
          },
          {
            title: '动作 2：点击卡片右侧下拉框选定专用工量具',
            actionText: cleanStepHints[1] || '打开该工序卡片右侧下拉框，选择对应的加工工具。',
            highlightControl: 'gt_craft_tools',
            tip: '划线用划针/钢直尺/角尺，钻孔前用样冲冲眼，锯割用手锯。',
            stageState: {
              craftFocusMode: 'tool',
              craftToolsReady: true,
            },
          },
        ],
      };
    }
  }

  // ===== 6. EXCEL SINGLE-STEP FOCUSED =====
  if (cat === 'excel') {
    const rangeMatch = joined.match(/\b([A-I]\d+\s*:\s*[A-I]\d+)\b/i);
    const cellMatch = joined.match(/\b([A-I]\d+)\b/i);
    const formulaMatch = joined.match(/(=[A-Z0-9_.:()$+\-*/,"]+)/i);
    const targetRange = (rangeMatch?.[1] || cellMatch?.[1] || 'D3').replace(/\s+/g, '').toUpperCase();
    const isMerge = /合并/.test(instr);
    const isSort = /排序|升序|降序/.test(instr);
    const isFilter = /筛选/.test(instr);
    const isChart = /图表|柱形图|折线图|饼图/.test(instr);
    const isFormula = /公式|=SUM|=AVERAGE|=MAX|=MIN|=COUNT|=IF|=RANK|自动求和|填充柄/.test(joined);

    if (isMerge) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：选中 ${targetRange} 并点击「合并后居中」`,
        summary: `只针对本步操作：先选中 ${targetRange}，再点击工具栏「合并后居中」。`,
        pitfall,
        frames: [
          {
            title: `动作 1：选中单元格区域 ${targetRange}`,
            actionText: cleanStepHints[0] || `在表格拖动或直接在左上角名称框输入「${targetRange}」后回车选中。`,
            highlightControl: 'range_box',
            tip: '只有选中多个连续格子（带冒号），合并按钮才会生效。',
            stageState: { rangeBox: targetRange, mergedTitle: false },
          },
          {
            title: '动作 2：点击上方工具栏「合并后居中」按钮',
            actionText: cleanStepHints[1] || '点击工具栏「合并后居中」，标题区域即合并并居中显示。',
            highlightControl: 'btn_merge',
            tip: '若需设置加粗或填充色，保持选中直接点工具栏即可。',
            stageState: { rangeBox: targetRange, mergedTitle: true },
          },
        ],
      };
    }

    if (isFormula) {
      const fText = formulaMatch?.[1] || '=SUM(B3:C3)';
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：在 ${targetRange} 输入公式并填充`,
        summary: `只针对本步操作：选中 ${targetRange} → 输入 ${fText}（或点「Σ 自动求和」）→ 回车或双击绿点填充柄。`,
        pitfall,
        frames: [
          {
            title: `动作 1：单击选中 ${targetRange} 并输入公式`,
            actionText: cleanStepHints[0] || `先点中单元格 ${targetRange}，确认名称框显示 ${targetRange}。`,
            highlightControl: 'cell_D2',
            tip: '必须以英文等号 = 开头，也可以直接点击工具栏「Σ 自动求和」一键生成。',
            stageState: { rangeBox: targetRange, formulaBar: '', cellValue: '', excelAutoSum: true },
          },
          {
            title: '动作 2：按 Enter 算出结果，并可用右下角绿点向下填充',
            actionText: cleanStepHints[1] || `在 fx 栏输入 ${fText} 按回车，随后可拖动/双击格角绿点「填充柄」自动计算整列。`,
            highlightControl: 'fx_bar',
            tip: '拖动或双击单元格右下角的绿色填充柄，公式行号会自动向下顺延！',
            stageState: { rangeBox: targetRange, formulaBar: fText, cellValue: '183', excelFillHandle: true },
          },
        ],
      };
    }

    if (isSort || isFilter || isChart) {
      return {
        ...baseTopic,
        id: `${baseTopic.id}_step_${stepNo}`,
        label: `第 ${stepNo} 步专场演示：${isChart ? '插入统计图表' : isSort ? '数据排序' : '条件筛选'}`,
        summary: `只针对本步操作：${instr}`,
        pitfall,
        frames: [
          {
            title: `动作 1：${isChart ? '点击工具栏「插入图表」' : `先点中目标列单元格（如 ${targetRange}）`}`,
            actionText: cleanStepHints[0] || baseTopic.frames[0]?.actionText || instr,
            highlightControl: isChart ? 'btn_chart' : isSort ? 'cell_D3' : 'btn_filter',
            tip: baseTopic.frames[0]?.tip || '',
            stageState: { rangeBox: targetRange, showChart: false, sortedDesc: false, filtered: false },
          },
          {
            title: `动作 2：${isChart ? '填好标题与区域并生成图表' : isSort ? '点击「升序 / 降序」完成排序' : '输入关键词并点击「应用筛选」'}`,
            actionText: cleanStepHints[1] || baseTopic.frames[1]?.actionText || instr,
            highlightControl: isChart ? 'chart_area' : isSort ? 'btn_sort' : 'excel_toolbar',
            tip: baseTopic.frames[1]?.tip || '',
            stageState: {
              rangeBox: targetRange,
              showChart: isChart,
              sortedDesc: isSort,
              filtered: isFilter,
            },
          },
        ],
      };
    }
  }

  // ===== 7. GENERIC SINGLE-STEP WRAPPER (Word/Web/File/Python/SQL/Math2/Fallback) =====
  // Always limit to exactly 2 actions strictly scoped to THIS single step!
  const firstFrame = baseTopic.frames[0];
  const lastFrame = baseTopic.frames[baseTopic.frames.length - 1] || firstFrame;

  const action1Text =
    cleanStepHints[0] ||
    firstFrame?.actionText ||
    `先在右侧工作区定位到与「${instr}」对应的工具栏或对象区域。`;
  const action2Text =
    cleanStepHints[1] ||
    lastFrame?.actionText ||
    `按照题目要求完成本步设置（${instr}），核对实时预览状态无误。`;
  const extraHintTip =
    cleanStepHints.slice(2).join('；') ||
    lastFrame?.tip ||
    firstFrame?.tip ||
    '做完本步即可点击左侧「完成并检查」验证是否通过。';

  return {
    ...baseTopic,
    id: `${baseTopic.id}_step_${stepNo}`,
    label: `第 ${stepNo} 步专场演示`,
    summary: `只演示本步具体操作：${instr}`,
    pitfall,
    frames: [
      {
        title: `动作 1：定位操作位置与目标工具`,
        actionText: action1Text,
        highlightControl: firstFrame?.highlightControl || '',
        tip: firstFrame?.tip || '先看清上方工具栏按钮或目标面板位置，再点击执行。',
        stageState: firstFrame?.stageState || {},
      },
      {
        title: `动作 2：执行设置并核对结果`,
        actionText: action2Text,
        highlightControl: lastFrame?.highlightControl || firstFrame?.highlightControl || '',
        tip: extraHintTip,
        stageState: lastFrame?.stageState || firstFrame?.stageState || {},
      },
    ],
  };
}

export default function StepGuideShowcase({
  topicId,
  questionType,
  stepNumber,
  questionTitle,
  stepInstruction,
  concreteSteps,
  pitfallTip,
  allowTopicSwitch = true,
  onSelectTopic,
}: Props) {
  const initialTopic = useMemo(
    () =>
      GUIDE_TOPICS.find((t) => t.id === topicId) ||
      (questionType ? GUIDE_TOPICS.find((t) => t.category === questionType) : undefined) ||
      GUIDE_TOPICS[0],
    [topicId, questionType]
  );

  const [selectedId, setSelectedId] = useState(initialTopic.id);
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>(() =>
    topicId || questionType ? getSubjectForType(initialTopic.category) : 'all'
  );
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showAllTopics, setShowAllTopics] = useState(!stepInstruction);

  useEffect(() => {
    const matched =
      (topicId ? GUIDE_TOPICS.find((t) => t.id === topicId) : undefined) ||
      (questionType ? GUIDE_TOPICS.find((t) => t.category === questionType) : undefined);
    Promise.resolve().then(() => {
      if (matched) {
        setSelectedId(matched.id);
        setSubjectTab(getSubjectForType(matched.category));
      }
      setFrameIndex(0);
      setPlaying(true);
      setShowAllTopics(!stepInstruction);
    });
  }, [topicId, questionType, stepNumber, stepInstruction]);

  const visibleCategories = useMemo(
    () =>
      subjectTab === 'all'
        ? CATEGORY_META
        : CATEGORY_META.filter((c) => c.subject === subjectTab),
    [subjectTab]
  );

  const baseTopic = useMemo(
    () => GUIDE_TOPICS.find((t) => t.id === selectedId) || initialTopic,
    [selectedId, initialTopic]
  );

  const isFocusedMode = Boolean(stepInstruction && (!allowTopicSwitch || !showAllTopics));

  const currentTopic = useMemo(() => {
    if (!isFocusedMode || !stepInstruction) return baseTopic;
    return buildFocusedStepTopic(baseTopic, {
      questionType: questionType || baseTopic.category,
      stepNumber,
      stepInstruction,
      concreteSteps,
      pitfallTip,
    });
  }, [isFocusedMode, stepInstruction, baseTopic, questionType, stepNumber, concreteSteps, pitfallTip]);

  const safeFrameIndex = Math.min(frameIndex, currentTopic.frames.length - 1);
  const currentFrame = currentTopic.frames[safeFrameIndex];

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) =>
        prev + 1 >= currentTopic.frames.length ? 0 : prev + 1
      );
    }, isFocusedMode ? 4200 : 3200);
    return () => clearInterval(timer);
  }, [playing, currentTopic.frames.length, currentTopic.id, isFocusedMode]);

  const selectTopic = (id: string) => {
    setSelectedId(id);
    setFrameIndex(0);
    setPlaying(true);
    setShowAllTopics(true);
    onSelectTopic?.(id);
  };

  return (
    <div className="space-y-4">
      {/* Contextual Question Banner when opened from an active exam step */}
      {(questionTitle || stepInstruction) && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-900">
              <Lightbulb className="w-4 h-4 text-sky-600 shrink-0" />
              <span>
                {stepNumber ? `第 ${stepNumber} 步专场演示` : '当前步骤专场演示'}
                {isFocusedMode ? ' · 仅演示本步具体操作' : ''}
                {questionTitle ? ` · ${questionTitle}` : ''}
              </span>
            </div>
            {allowTopicSwitch && stepInstruction && (
              <button
                type="button"
                onClick={() => {
                  setShowAllTopics((prev) => !prev);
                  setFrameIndex(0);
                }}
                className="h-6 px-2.5 rounded-md border border-sky-300 bg-white hover:bg-sky-100 text-[11px] font-medium text-sky-800 whitespace-nowrap shrink-0"
              >
                {showAllTopics ? '回到本步专场演示' : '查看全部题型通览'}
              </button>
            )}
          </div>
          {stepInstruction && (
            <p className="text-xs text-slate-800 leading-relaxed pl-6">
              本步要求：{stepInstruction}
            </p>
          )}
        </div>
      )}

      {/* Optional Topic Directory Switcher (Hidden in Focused Single-Step Mode unless explicitly toggled on /guide) */}
      {allowTopicSwitch && showAllTopics && (
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              选择操作题型与动画演示主题：
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: '全部学科' },
                  { id: 'it', label: '高中信息技术' },
                  { id: 'gt', label: '高中通用技术' },
                  { id: 'math2', label: '高二数学' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubjectTab(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    subjectTab === tab.id
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {visibleCategories.map((cat) => {
              const Icon = cat.icon;
              const items = GUIDE_TOPICS.filter((t) => t.category === cat.id);
              const isCatActive = currentTopic.category === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`rounded-lg border p-2.5 space-y-1.5 ${
                    isCatActive
                      ? 'border-sky-300 bg-sky-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-slate-800">
                    <span className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>{cat.label}</span>
                    </span>
                    <span className="text-[10px] font-normal text-slate-500">
                      {cat.subject === 'gt'
                        ? '通用技术'
                        : cat.subject === 'math2'
                          ? '高二数学'
                          : '信息技术'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTopic(item.id)}
                        className={`text-left text-[11px] px-2 py-1 rounded transition-colors ${
                          item.id === currentTopic.id
                            ? 'bg-sky-600 text-white font-medium'
                            : 'text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        {item.label.replace(/^[^：:]+[：:]?\s*/, '')}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two-zone Educational Simulation Stage (Viewport-contained) */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Left/Top: Animated Mock Simulator Canvas + Playback Controls */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {currentTopic.label}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {currentTopic.summary}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIndex((prev) =>
                    prev === 0 ? currentTopic.frames.length - 1 : prev - 1
                  );
                }}
                aria-label="上一步演示"
                className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 hover:bg-slate-100 flex items-center"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1"
              >
                {playing ? (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>暂停</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>自动演示</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIndex((prev) =>
                    prev + 1 >= currentTopic.frames.length ? 0 : prev + 1
                  );
                }}
                aria-label="下一步演示"
                className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 hover:bg-slate-100 flex items-center"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFrameIndex(0);
                  setPlaying(true);
                }}
                aria-label="重播"
                className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 hover:bg-slate-100 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">重播</span>
              </button>
            </div>
          </div>

          {/* Interactive Mock Simulator Canvas */}
          <div className="p-4 bg-slate-100/80 min-h-[290px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentTopic.id}-${safeFrameIndex}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                <MockSimulatorStage
                  category={currentTopic.category}
                  frame={currentFrame}
                />
              </motion.div>
            </AnimatePresence>

            {/* Step Progress Bar inside Canvas Footer */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                {currentTopic.frames.map((f, idx) => (
                  <button
                    key={f.title}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setFrameIndex(idx);
                    }}
                    className={`h-6 px-2.5 rounded-md font-medium tabular-nums transition-colors ${
                      idx === safeFrameIndex
                        ? 'bg-sky-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isFocusedMode ? `动作 ${idx + 1}` : `步骤 ${idx + 1}`}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {safeFrameIndex + 1} / {currentTopic.frames.length}
              </span>
            </div>
          </div>
        </div>

        {/* Right/Bottom: Step-by-Step Beginner Instructions & Pitfall Callout */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900">
                {isFocusedMode
                  ? `第 ${stepNumber || 1} 步 · 手把手动作拆解`
                  : '小白分步操作讲解'}
              </div>
              {isFocusedMode && (
                <span className="text-[11px] text-sky-700 font-medium">
                  共 {currentTopic.frames.length} 个连续动作
                </span>
              )}
            </div>
            <div className="space-y-2">
              {currentTopic.frames.map((frame, idx) => {
                const isActive = idx === safeFrameIndex;
                const isDone = idx < safeFrameIndex;
                return (
                  <button
                    key={frame.title}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setFrameIndex(idx);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors space-y-1 ${
                      isActive
                        ? 'bg-sky-50 border-sky-300'
                        : isDone
                          ? 'bg-teal-50/40 border-teal-200'
                          : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          isActive
                            ? 'text-sky-800'
                            : isDone
                              ? 'text-teal-800'
                              : 'text-slate-800'
                        }`}
                      >
                        {frame.title}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {frame.actionText}
                    </p>
                    {isActive && (
                      <div className="text-[11px] text-sky-700 pt-1">
                        操作要点：{frame.tip}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">常见扣分坑点提醒</div>
              <p className="leading-relaxed text-amber-900">
                {currentTopic.pitfall}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PointerHint({ label }: { label: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold shadow-sm whitespace-nowrap"
    >
      <MousePointerClick className="w-3 h-3" />
      <span>{label}</span>
    </motion.span>
  );
}

function MockSimulatorStage({
  category,
  frame,
}: {
  category: QuestionType;
  frame: DemoFrame;
}) {
  const hc = frame.highlightControl;
  const st = frame.stageState;

  if (category === 'word') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        {/* Toolbar */}
        <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'toolbar_style'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {st.paraStyled ? '黑体 · 18pt · B · 居中' : '宋体 · 12pt · 左对齐'}
          </span>
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'btn_add_para'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            新增段落
          </span>
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'btn_table'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            插入表格
          </span>
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'btn_image'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            插入图片
          </span>
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'btn_find'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            查找替换
          </span>
          <span
            className={`px-2 py-1 rounded border text-[11px] ${
              hc === 'btn_page_setup'
                ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            页面设置
          </span>
          {hc.startsWith('btn_') || hc === 'toolbar_style' ? (
            <PointerHint label="点这里" />
          ) : null}
        </div>

        {/* Find & replace bar */}
        {st.showFindBar && (
          <div className="bg-sky-50 border-b border-sky-200 px-3 py-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-2 py-0.5 bg-white border border-sky-200 rounded">
              查找内容：信息技述
            </span>
            <span className="px-2 py-0.5 bg-white border border-sky-200 rounded">
              替换为：信息技术
            </span>
            <span
              className={`px-2.5 py-0.5 rounded bg-sky-600 text-white font-medium ${
                hc === 'find_bar_btn' ? 'ring-2 ring-amber-400' : ''
              }`}
            >
              全部替换
            </span>
            {hc === 'find_bar_btn' && <PointerHint label="点击全部替换" />}
          </div>
        )}

        {/* White paper page */}
        <div className="p-4 space-y-2.5 bg-white">
          <div
            className={`border border-dashed rounded px-2 py-1 text-[11px] flex items-center justify-between ${
              hc === 'header_box'
                ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200 text-sky-900'
                : 'border-slate-300 text-slate-400'
            }`}
          >
            <span>
              {st.headerEdited ? '页眉：高一信息技术学业练习' : '点击此处编辑页眉...'}
            </span>
            {hc === 'header_box' && <PointerHint label="点进页眉" />}
          </div>

          <div
            className={`p-2 rounded transition-colors ${
              st.selectedPara === 0
                ? 'border border-dashed border-sky-500 bg-sky-50/40'
                : 'border border-transparent'
            } ${
              st.paraStyled
                ? 'text-center font-bold text-sm text-slate-900'
                : 'text-left text-xs text-slate-700'
            }`}
          >
            校园信息技术活动周通知
            {hc === 'para_0' && (
              <span className="ml-2">
                <PointerHint label="选中第1段" />
              </span>
            )}
          </div>

          <div
            className={`p-2 rounded text-[11px] leading-relaxed ${
              st.selectedPara === 1
                ? 'border border-dashed border-sky-500 bg-sky-50/40'
                : 'border border-transparent'
            } text-slate-600`}
          >
            {st.replacedText
              ? '为提升同学们的信息技术实践能力，学校将于本周五举办活动。'
              : '为提升同学们的信息技述实践能力，学校将于本周五举办活动。'}
            {hc === 'para_1' && (
              <span className="ml-2">
                <PointerHint label="核对正文" />
              </span>
            )}
          </div>

          {st.hasTable && (
            <div
              className={`rounded border p-2 ${
                hc === 'table_area'
                  ? 'border-sky-500 ring-2 ring-sky-200'
                  : 'border-slate-200'
              }`}
            >
              <table className="w-full border-collapse text-[11px]">
                <tbody>
                  <tr className="bg-slate-100 font-semibold">
                    <td className="border border-slate-300 px-2 py-1">项目名称</td>
                    <td className="border border-slate-300 px-2 py-1">负责班级</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2 py-1">
                      {st.tableFilled ? '网页设计展示' : '（点此输入）'}
                    </td>
                    <td className="border border-slate-300 px-2 py-1">
                      {st.tableFilled ? '高一(2)班' : '（点此输入）'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {st.hasImage && (
            <div
              className={`rounded border p-2.5 bg-slate-50 flex items-center justify-between ${
                hc === 'image_area'
                  ? 'border-sky-500 ring-2 ring-sky-200'
                  : 'border-slate-200'
              }`}
            >
              <span className="text-[11px] text-slate-700">
                [已插入图片] alt=&quot;活动海报&quot; · 宽度 260px
              </span>
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
            </div>
          )}

          {st.pageSetupApplied && (
            <div className="text-[11px] text-teal-700 bg-teal-50 border border-teal-200 rounded px-2.5 py-1.5">
              已应用页面设置：纸张方向与页边距参数已保存
            </div>
          )}
        </div>
      </div>
    );
  }

  if (category === 'excel') {
    const rows = st.sortedDesc
      ? [
          { name: '李华', b: '95', c: '92', d: st.cellValue || '187' },
          { name: '王明', b: '88', c: '90', d: '178' },
        ]
      : st.filtered
        ? [{ name: '李华', b: '95', c: '92', d: '187' }]
        : [
            { name: '王明', b: '88', c: '90', d: st.cellValue || '' },
            { name: '李华', b: '95', c: '92', d: '187' },
          ];

    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        {/* Excel Ribbon Toolbar */}
        <div
          className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5 ${
            hc === 'excel_toolbar' ? 'ring-2 ring-emerald-400 bg-emerald-50/40' : ''
          }`}
        >
          <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-white font-bold">
            B
          </span>
          <span className="px-2 py-0.5 rounded border border-slate-200 bg-white text-[11px]">
            居中
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              hc === 'btn_merge'
                ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold ring-2 ring-emerald-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            合并后居中
          </span>
          <span className="px-2 py-0.5 rounded border border-slate-200 bg-white text-[11px]">
            数字格式
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              st.excelAutoSum
                ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold ring-2 ring-emerald-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            Σ 自动求和
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              hc === 'btn_sort'
                ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold ring-2 ring-emerald-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            升序 / 降序
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              hc === 'btn_filter'
                ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold ring-2 ring-emerald-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            筛选
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              hc === 'btn_chart'
                ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold ring-2 ring-emerald-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            插入图表
          </span>
          {['btn_merge', 'btn_sort', 'btn_filter', 'btn_chart', 'excel_toolbar'].includes(hc) && (
            <PointerHint label="点这里" />
          )}
        </div>

        {/* Formula Bar */}
        <div className="px-2.5 py-1.5 border-b border-slate-200 flex items-center gap-2 bg-white">
          <div
            className={`px-2 py-0.5 rounded border text-[11px] font-mono tabular-nums min-w-[60px] text-center ${
              hc === 'range_box'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold ring-2 ring-emerald-200'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            {st.rangeBox || 'D2'}
          </div>
          <span className="text-slate-500 font-serif italic font-bold text-xs">fx</span>
          <div
            className={`flex-1 px-2 py-0.5 rounded border font-mono text-[11px] min-h-[24px] flex items-center justify-between ${
              hc === 'fx_bar'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200'
                : 'border-slate-200 bg-slate-50/50 text-slate-700'
            }`}
          >
            <span>{st.formulaBar || '（在此输入内容或以 = 开头的公式）'}</span>
            {hc === 'fx_bar' && <PointerHint label="输入后按Enter" />}
          </div>
        </div>

        {/* Grid */}
        <div className="p-2.5 bg-white">
          <table className="w-full border-collapse text-[11px] tabular-nums">
            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th className="border border-slate-300 w-7 py-1" />
                <th className="border border-slate-300 py-1">A</th>
                <th className="border border-slate-300 py-1">B</th>
                <th className="border border-slate-300 py-1">C</th>
                <th className="border border-slate-300 py-1">D</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-100 text-center text-slate-500 py-1">
                  1
                </td>
                {st.mergedTitle ? (
                  <td
                    colSpan={4}
                    className="border border-slate-300 bg-emerald-50 text-center font-bold py-1 text-slate-900 outline-2 -outline-offset-2 outline-emerald-700"
                  >
                    {st.cellValue || '高一信息技术会考成绩表（已合并后居中）'}
                  </td>
                ) : (
                  <>
                    <td
                      className={`border border-slate-300 px-2 py-1 ${
                        hc === 'cell_A1' ? 'outline-2 -outline-offset-2 outline-emerald-700 bg-emerald-50 font-semibold' : ''
                      }`}
                    >
                      {st.cellValue || '成绩表'}
                    </td>
                    <td className="border border-slate-300 px-2 py-1" />
                    <td className="border border-slate-300 px-2 py-1" />
                    <td className="border border-slate-300 px-2 py-1" />
                  </>
                )}
              </tr>
              <tr className={st.styledHeader ? 'bg-sky-100 font-bold text-center' : 'bg-slate-50/60'}>
                <td className="border border-slate-300 bg-slate-100 text-center text-slate-500 py-1">
                  2
                </td>
                <td className="border border-slate-300 px-2 py-1">姓名</td>
                <td className="border border-slate-300 px-2 py-1">笔试</td>
                <td className="border border-slate-300 px-2 py-1">上机</td>
                <td
                  className={`border border-slate-300 px-2 py-1 relative ${
                    hc === 'cell_D2' ? 'outline-2 -outline-offset-2 outline-emerald-700 bg-emerald-50 font-semibold' : ''
                  }`}
                >
                  {rows[0].d ? rows[0].d : '总分'}
                </td>
              </tr>
              {rows.map((r, i) => (
                <tr key={r.name}>
                  <td className="border border-slate-300 bg-slate-100 text-center text-slate-500 py-1">
                    {i + 3}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.b}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.c}</td>
                  <td
                    className={`border border-slate-300 px-2 py-1 relative ${
                      i === 0 && (hc === 'cell_D3' || st.excelFillHandle)
                        ? 'outline-2 -outline-offset-2 outline-emerald-700 bg-emerald-50 font-semibold'
                        : ''
                    }`}
                  >
                    {r.d || '待计算'}
                    {i === 0 && st.excelFillHandle && (
                      <span
                        title="填充柄"
                        className="w-2.5 h-2.5 bg-emerald-700 border border-white absolute -right-1 -bottom-1"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {st.showChart && (
            <div className="mt-2.5 p-2.5 rounded-lg border border-teal-200 bg-teal-50/60 flex items-center justify-between text-[11px] text-teal-900">
              <span>统计图表已生成（柱形图 · 成绩对比分析）</span>
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
            </div>
          )}
        </div>

        {/* Bottom Sheet Tab Bar */}
        <div className="bg-slate-100 border-t border-slate-200 px-2.5 py-1 flex items-center justify-between text-[10px] text-slate-500">
          <span className="px-2 py-0.5 bg-white border border-slate-300 border-b-2 border-b-emerald-600 rounded-t text-emerald-800 font-semibold">
            Sheet1
          </span>
          <span className="tabular-nums">拖动或双击单元格右下角绿点可向下填充公式</span>
        </div>
      </div>
    );
  }

  if (category === 'web') {
    const files = st.filesList || ['index.html', 'style.css'];
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`flex items-center gap-1.5 ${
              hc === 'web_tabs' ? 'ring-2 ring-sky-300 rounded p-0.5' : ''
            }`}
          >
            {files.map((f) => (
              <span
                key={f}
                className={`px-2.5 py-1 rounded text-[11px] font-mono ${
                  st.activeFile === f
                    ? 'bg-sky-600 text-white font-semibold'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {f}
              </span>
            ))}
            <span
              className={`px-2 py-1 rounded border text-[11px] ${
                hc === 'btn_new_web_file'
                  ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              + 新建文件
            </span>
          </div>
          <div
            className={`flex items-center gap-1 ${
              hc === 'web_quick_btns' ? 'ring-2 ring-sky-300 rounded p-0.5 bg-sky-50' : ''
            }`}
          >
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono">
              + h1
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono">
              + img
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono">
              + a
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] whitespace-pre-wrap min-h-[140px]">
            {st.codeSnippet || '<body>\n  <h1>网页标题</h1>\n</body>'}
          </div>
          <div
            className={`p-3 bg-white min-h-[140px] ${
              hc === 'web_preview' ? 'ring-2 ring-inset ring-sky-300' : ''
            }`}
          >
            <div className="text-[10px] text-slate-400 mb-2">实时页面预览</div>
            {st.previewHeading ? (
              <div
                className={`text-base font-bold ${
                  st.previewStyled ? 'text-blue-700 text-center' : 'text-slate-900'
                }`}
              >
                {st.previewHeading}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400">
                （在左侧输入 HTML/CSS 后，这里会实时显示网页效果）
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (category === 'python') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-slate-700">
              main.py
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600">
              + input
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600">
              + for
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-600">
              + def
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                hc === 'btn_py_run'
                  ? 'bg-sky-600 text-white ring-2 ring-amber-400'
                  : 'bg-sky-600 text-white'
              }`}
            >
              运行代码
            </span>
            {hc === 'btn_py_run' && <PointerHint label="点这里运行" />}
          </div>
        </div>

        <div
          className={`p-3 bg-slate-900 text-slate-100 font-mono text-[11px] whitespace-pre-wrap min-h-[116px] ${
            hc === 'py_editor' ? 'ring-2 ring-inset ring-sky-400' : ''
          }`}
        >
          {st.pyCode || 'n = int(input())\nprint(n * 2)'}
        </div>

        <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50">
          <div className="p-2.5 space-y-1">
            <div className="text-[10px] font-semibold text-slate-500">
              标准输入（stdin）
            </div>
            <pre className="font-mono text-[11px] text-slate-700 bg-white border border-slate-200 rounded p-1.5 min-h-[42px]">
              {st.pyStdin || '（无输入数据）'}
            </pre>
          </div>
          <div
            className={`p-2.5 space-y-1 ${
              hc === 'py_output' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
              <span>运行输出（stdout）</span>
              {st.pyBadge && (
                <span className="text-teal-700">{st.pyBadge}</span>
              )}
            </div>
            <pre className="font-mono text-[11px] text-teal-800 bg-white border border-slate-200 rounded p-1.5 min-h-[42px]">
              {st.pyStdout || '（点击「运行代码」查看输出结果）'}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  if (category === 'database') {
    const tCols = st.sqlTableCols || ['id', 'name', 'score'];
    const tRows = st.sqlTableRows || [
      [1, '示例A', 90],
      [2, '示例B', 85],
    ];
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700">
              SELECT ... FROM
            </span>
            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700">
              GROUP BY
            </span>
            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700">
              ORDER BY DESC
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                hc === 'btn_sql_run'
                  ? 'bg-sky-600 text-white ring-2 ring-amber-400'
                  : 'bg-sky-600 text-white'
              }`}
            >
              执行 SQL
            </span>
            {hc === 'btn_sql_run' && <PointerHint label="点这里执行" />}
          </div>
        </div>

        <div className="grid sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div
            className={`sm:col-span-5 p-2.5 bg-slate-50/60 space-y-1.5 ${
              hc === 'sql_schema' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
              <span>数据表：{st.sqlTableName || 'books'}</span>
              {st.sqlActionNote && (
                <span className="text-sky-700 font-medium">{st.sqlActionNote}</span>
              )}
            </div>
            <table className="w-full border-collapse text-[10px] tabular-nums bg-white">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  {tCols.map((c) => (
                    <th key={c} className="border border-slate-200 px-1.5 py-0.5 text-left font-mono">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tRows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((val, cIdx) => (
                      <td key={cIdx} className="border border-slate-200 px-1.5 py-0.5 text-slate-700">
                        {String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:col-span-7 flex flex-col divide-y divide-slate-200">
            <div
              className={`p-2.5 bg-slate-900 text-slate-100 font-mono text-[11px] whitespace-pre-wrap min-h-[72px] ${
                hc === 'sql_editor' ? 'ring-2 ring-inset ring-sky-400' : ''
              }`}
            >
              {st.sqlText || 'SELECT * FROM books;'}
            </div>
            <div
              className={`p-2.5 bg-white min-h-[76px] space-y-1 ${
                hc === 'sql_result' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/30' : ''
              }`}
            >
              <div className="text-[10px] font-semibold text-slate-500">
                SQL 查询结果
              </div>
              {st.sqlResultCols && st.sqlResultRows ? (
                <table className="w-full border-collapse text-[10px] tabular-nums">
                  <thead>
                    <tr className="bg-teal-50 text-teal-900">
                      {st.sqlResultCols.map((c) => (
                        <th key={c} className="border border-teal-200 px-1.5 py-0.5 text-left font-mono">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {st.sqlResultRows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="border border-slate-200 px-1.5 py-0.5 text-slate-800">
                            {String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-[11px] text-slate-400">
                  （点击「执行 SQL」后此处显示查询结果表格）
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= GT: SKETCH 3-VIEW =================
  if (category === 'sketch3view') {
    const targetView = st.sketchTargetView;
    const targetStyle = st.sketchTargetStyle || (st.sketchShowHidden ? 'dashed' : st.sketchCenterLine ? 'center' : 'solid');
    const coords = st.sketchTargetCoords;
    const isFocusedSketch = Boolean(targetView);

    // 1:1 Single-Step Focused Sketch Stage (shows ONLY the target toolbar & zoomed target view with numbered grid)
    if (isFocusedSketch) {
      const gridCols = 8;
      const gridRows = 6;
      const cellPx = 28;
      const pad = 24;
      const svgW = gridCols * cellPx + pad * 2;
      const svgH = gridRows * cellPx + pad * 2;
      const toSvg = (gx: number, gy: number) => ({
        x: pad + Math.max(0, Math.min(gridCols, gx)) * cellPx,
        y: pad + Math.max(0, Math.min(gridRows, gy)) * cellPx,
      });

      const viewTitle =
        targetView === 'dim'
          ? '尺寸标注与已画图线清单'
          : SKETCH_VIEW_CN[targetView as 'front' | 'top' | 'left'];
      const p1 = coords ? toSvg(coords.x1, coords.y1) : toSvg(2, 1);
      const p2 = coords ? toSvg(coords.x2, coords.y2) : toSvg(2, 5);
      const dashArray =
        targetStyle === 'dashed'
          ? '5 4'
          : targetStyle === 'center'
            ? '8 3 2 3'
            : undefined;

      return (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
          {/* Exact 1:1 Simulator Toolbar */}
          <div
            className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5 ${
              st.sketchStageAction === 'select_tool'
                ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40'
                : ''
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                targetStyle !== 'erase'
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              画线工具
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                targetStyle === 'erase'
                  ? 'bg-sky-600 border-sky-600 text-white ring-2 ring-amber-400'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              橡皮擦
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] border ${
                targetStyle === 'solid'
                  ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold ring-2 ring-sky-300'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              粗实线（可见轮廓）
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] border ${
                targetStyle === 'dashed'
                  ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold ring-2 ring-sky-300'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              虚线（不可见轮廓）
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] border ${
                targetStyle === 'center'
                  ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold ring-2 ring-sky-300'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              细点画线（对称轴线）
            </span>
            {st.sketchStageAction === 'select_tool' && (
              <PointerHint
                label={
                  targetStyle === 'erase'
                    ? '先点橡皮擦'
                    : `先点「${SKETCH_STYLE_CN[targetStyle].replace(/（.*）/, '')}」`
                }
              />
            )}
          </div>

          {/* Focused Single Target Panel (NO unrelated views or unrelated dimensions!) */}
          <div className="p-3 bg-slate-50/50">
            {targetView === 'dim' ? (
              <div className="bg-white border-2 border-sky-400 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    尺寸标注与已画图线清单（位于画板右下角）
                  </span>
                  <PointerHint label="在这里填纯数字" />
                </div>
                <div className="flex items-center gap-2 bg-sky-50/50 border border-sky-200 rounded-lg p-3">
                  <span className="text-xs font-medium text-slate-700 flex-1">
                    {st.sketchTargetDimLabel || '总长 L (mm)'}
                  </span>
                  <div className="w-28 h-8 px-2.5 rounded border-2 border-sky-500 bg-white font-mono text-xs font-bold text-sky-900 flex items-center justify-end tabular-nums">
                    填写数值
                  </div>
                  <span className="text-xs text-slate-500">mm</span>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-sky-300 rounded-xl p-3 flex flex-col items-center">
                <div className="w-full flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900">
                    聚焦目标区域：{viewTitle}
                  </span>
                  {coords && (
                    <span className="text-[11px] font-mono tabular-nums text-sky-700 font-semibold">
                      坐标 ({coords.x1},{coords.y1}) → ({coords.x2},{coords.y2})
                    </span>
                  )}
                </div>

                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full max-w-[330px] bg-slate-50 border border-slate-200 rounded-lg select-none"
                >
                  {/* Numbered grid matching ThreeViewSketchSimulator 1:1 */}
                  {Array.from({ length: gridCols + 1 }).map((_, gx) => {
                    const { x } = toSvg(gx, 0);
                    return (
                      <g key={`fgx-${gx}`}>
                        <line
                          x1={x}
                          y1={pad}
                          x2={x}
                          y2={pad + gridRows * cellPx}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={x}
                          y={14}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#64748b"
                          fontFamily="monospace"
                        >
                          {gx}
                        </text>
                      </g>
                    );
                  })}
                  {Array.from({ length: gridRows + 1 }).map((_, gy) => {
                    const { y } = toSvg(0, gy);
                    return (
                      <g key={`fgy-${gy}`}>
                        <line
                          x1={pad}
                          y1={y}
                          x2={pad + gridCols * cellPx}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={12}
                          y={y + 3}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#64748b"
                          fontFamily="monospace"
                        >
                          {gy}
                        </text>
                      </g>
                    );
                  })}

                  {/* Faint base outer box */}
                  <rect
                    x={toSvg(1, 1).x}
                    y={toSvg(1, 1).y}
                    width={6 * cellPx}
                    height={4 * cellPx}
                    fill="none"
                    stroke="#475569"
                    strokeWidth={2}
                  />

                  {/* Highlighted Target Line & Start/End Dots */}
                  {coords && (
                    <>
                      {st.sketchStageAction === 'draw_line' && (
                        <motion.line
                          initial={{ opacity: 0.25 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.45 }}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#0284c7"
                          strokeWidth={3}
                          strokeDasharray={dashArray}
                        />
                      )}
                      {st.sketchStageAction === 'erase_line' && (
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#dc2626"
                          strokeWidth={3}
                          strokeDasharray="4 3"
                        />
                      )}

                      {/* Start point highlight */}
                      <circle cx={p1.x} cy={p1.y} r={5.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.5} />
                      <rect x={p1.x + 7} y={p1.y - 9} width={38} height={15} rx={3} fill="#fef3c7" stroke="#f59e0b" />
                      <text
                        x={p1.x + 26}
                        y={p1.y + 2}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="monospace"
                        fill="#78350f"
                      >
                        ({coords.x1},{coords.y1})
                      </text>

                      {/* End point highlight */}
                      <circle cx={p2.x} cy={p2.y} r={5.5} fill="#0284c7" stroke="#0f172a" strokeWidth={1.5} />
                      <rect x={p2.x + 7} y={p2.y - 9} width={38} height={15} rx={3} fill="#e0f2fe" stroke="#0284c7" />
                      <text
                        x={p2.x + 26}
                        y={p2.y + 2}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="monospace"
                        fill="#0c4a6e"
                      >
                        ({coords.x2},{coords.y2})
                      </text>
                    </>
                  )}
                </svg>

                {coords && (
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-700">
                    <PointerHint
                      label={
                        st.sketchStageAction === 'erase_line'
                          ? '点击多余红/蓝线擦除'
                          : st.sketchStageAction === 'draw_line'
                            ? `依次点击 (${coords.x1},${coords.y1}) 和 (${coords.x2},${coords.y2})`
                            : '确认坐标位置'
                      }
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    // Overview Stage (used when browsing full topic directory)
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div
          className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5 ${
            hc === 'gt_sketch_style' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
          }`}
        >
          <span className="px-2 py-0.5 rounded bg-sky-600 text-white text-[11px] font-medium">
            画线工具
          </span>
          <span className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 text-[11px]">
            橡皮擦
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              !st.sketchShowHidden && !st.sketchCenterLine
                ? 'border-sky-400 bg-sky-50 text-sky-900 font-medium'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            粗实线（可见轮廓）
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              st.sketchShowHidden
                ? 'border-sky-400 bg-sky-50 text-sky-900 font-medium'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            虚线（不可见轮廓）
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] ${
              st.sketchCenterLine
                ? 'border-sky-400 bg-sky-50 text-sky-900 font-medium'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            细点画线（对称轴线）
          </span>
          {hc === 'gt_sketch_style' && <PointerHint label="选好对应线型" />}
        </div>

        <div
          className={`p-3 grid grid-cols-2 gap-3 bg-slate-50/40 ${
            hc === 'gt_sketch_canvas' ? 'ring-2 ring-inset ring-sky-400' : ''
          }`}
        >
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <div className="text-[10px] font-semibold text-slate-500 mb-1">
              主视图（长 × 高）
            </div>
            <svg viewBox="0 0 120 75" className="w-full h-24 bg-slate-50 rounded border border-slate-100">
              <rect x="20" y="15" width="80" height="45" fill="none" stroke="#0f172a" strokeWidth="2" />
              <line x1="20" y1="35" x2="100" y2="35" stroke="#0284c7" strokeWidth="2" />
              {st.sketchShowHidden && (
                <line x1="45" y1="35" x2="45" y2="60" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" />
              )}
              {st.sketchCenterLine && (
                <line x1="60" y1="10" x2="60" y2="65" stroke="#0f766e" strokeWidth="1.2" strokeDasharray="6 2 2 2" />
              )}
            </svg>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <div className="text-[10px] font-semibold text-slate-500 mb-1">
              左视图（宽 × 高）
            </div>
            <svg viewBox="0 0 120 75" className="w-full h-24 bg-slate-50 rounded border border-slate-100">
              <rect x="30" y="15" width="60" height="45" fill="none" stroke="#0f172a" strokeWidth="2" />
              <line x1="30" y1="35" x2="90" y2="35" stroke="#0284c7" strokeWidth="2" />
              {st.sketchShowHidden && (
                <line x1="30" y1="48" x2="90" y2="48" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" />
              )}
            </svg>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <div className="text-[10px] font-semibold text-slate-500 mb-1">
              俯视图（长 × 宽）
            </div>
            <svg viewBox="0 0 120 65" className="w-full h-20 bg-slate-50 rounded border border-slate-100">
              <rect x="20" y="12" width="80" height="40" fill="none" stroke="#0f172a" strokeWidth="2" />
              <rect x="40" y="22" width="40" height="20" fill="none" stroke="#0284c7" strokeWidth="1.8" />
            </svg>
          </div>
          <div
            className={`bg-white border border-slate-200 rounded-lg p-2.5 flex flex-col justify-center ${
              hc === 'gt_sketch_dim' ? 'ring-2 ring-sky-400 bg-sky-50/40' : ''
            }`}
          >
            <div className="text-[10px] font-semibold text-slate-500">尺寸标注与已画图线清单</div>
            <div className="text-xs font-mono font-bold text-slate-800 mt-1 tabular-nums">
              {st.sketchDimText || '保持长对正、高平齐、宽相等'}
            </div>
            {hc === 'gt_sketch_dim' && <div className="mt-1.5"><PointerHint label="核对尺寸数值" /></div>}
          </div>
        </div>
      </div>
    );
  }

  // ================= GT: CIRCUIT =================
  if (category === 'circuit') {
    const pins = st.circuitTargetPins;
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div
          className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2 ${
            hc === 'gt_circuit_power' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                st.circuitPowered
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              {st.circuitPowered ? '电源总开关：已通电' : '电源总开关：已断开'}
            </span>
            {hc === 'gt_circuit_power' && <PointerHint label="点这里切换通电" />}
          </div>
          {pins && (
            <span className="font-mono text-[11px] text-sky-700 font-semibold">
              目标连线：{pins[0]} → {pins[1]}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div
            className={`sm:col-span-4 p-2.5 bg-slate-50/60 space-y-2 ${
              hc === 'gt_circuit_env' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
            }`}
          >
            <div className="text-[10px] font-semibold text-slate-500">
              {st.circuitFocusMode === 'param' ? '元件参数调节' : '环境参数模拟'}
            </div>
            <div className="p-2 rounded border border-slate-200 bg-white text-[11px] font-mono text-slate-700 tabular-nums">
              {st.circuitEnvText || '光照度：20 lx / 温度：25 °C'}
            </div>
            <div
              className={`p-2 rounded border text-[11px] font-medium ${
                st.circuitLedOn
                  ? 'border-teal-300 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              执行器件：{st.circuitLedOn ? '已导通点亮' : '未导通'}
            </div>
            {hc === 'gt_circuit_env' && <PointerHint label="在这里调节数值" />}
          </div>

          <div
            className={`sm:col-span-8 p-3 bg-white ${
              hc === 'gt_circuit_board' ? 'ring-2 ring-inset ring-sky-400' : ''
            }`}
          >
            <svg viewBox="0 0 280 120" className="w-full h-36 bg-slate-50 rounded-lg border border-slate-200">
              <rect x="16" y="42" width="44" height="32" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
              <text x="38" y="62" textAnchor="middle" fontSize="11" fill="#0369a1" fontWeight="bold">
                {pins ? pins[0].split('.')[0].toUpperCase() : 'VCC'}
              </text>

              <rect x="92" y="42" width="56" height="32" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
              <text x="120" y="62" textAnchor="middle" fontSize="10" fill="#92400e">
                {pins ? pins[1].split('.')[0].toUpperCase() : '传感器/R'}
              </text>

              <circle cx="194" cy="58" r="17" fill={st.circuitLedOn ? '#fde047' : '#f1f5f9'} stroke={st.circuitLedOn ? '#ca8a04' : '#64748b'} strokeWidth="2" />
              <text x="194" y="62" textAnchor="middle" fontSize="10" fill="#0f172a" fontWeight="bold">LED</text>

              <rect x="230" y="42" width="36" height="32" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
              <text x="248" y="62" textAnchor="middle" fontSize="10" fill="#334155">GND</text>

              {/* Pin dots for 1:1 pin-to-pin wiring guidance */}
              <circle
                cx="60"
                cy="58"
                r={st.circuitStepAction === 'click_pin_1' ? 5.5 : 4}
                fill={st.circuitStepAction === 'click_pin_1' ? '#f59e0b' : '#0284c7'}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              <circle
                cx="92"
                cy="58"
                r={st.circuitStepAction === 'click_pin_2' ? 5.5 : 4}
                fill={st.circuitStepAction === 'click_pin_2' ? '#f59e0b' : '#0284c7'}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              {pins && (
                <>
                  <text x="58" y="34" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#0369a1" fontWeight="bold">
                    {pins[0]}
                  </text>
                  <text x="108" y="34" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#92400e" fontWeight="bold">
                    {pins[1]}
                  </text>
                </>
              )}

              <line
                x1="60"
                y1="58"
                x2="92"
                y2="58"
                stroke={st.circuitWired ? '#0284c7' : '#cbd5e1'}
                strokeWidth="2.5"
                strokeDasharray={st.circuitWired ? undefined : '4 3'}
              />
              <line
                x1="148"
                y1="58"
                x2="177"
                y2="58"
                stroke={st.circuitWired && !pins ? '#0284c7' : '#cbd5e1'}
                strokeWidth="2.5"
                strokeDasharray={st.circuitWired && !pins ? undefined : '4 3'}
              />
              <line
                x1="211"
                y1="58"
                x2="230"
                y2="58"
                stroke={st.circuitWired && !pins ? '#0284c7' : '#cbd5e1'}
                strokeWidth="2.5"
                strokeDasharray={st.circuitWired && !pins ? undefined : '4 3'}
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // ================= GT: STRUCTURE =================
  if (category === 'structure') {
    const nodes = st.structTargetNodes || ['A', 'C'];
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div
          className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2 ${
            hc === 'gt_struct_controls' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
          }`}
        >
          <div className="flex items-center gap-1.5">
            {st.structMaterialLabel ? (
              <span className="px-2 py-0.5 rounded border border-sky-400 bg-sky-50 text-sky-900 font-semibold text-[11px]">
                材料：{st.structMaterialLabel}
              </span>
            ) : null}
            <span className="text-[11px] font-medium text-slate-700">
              {st.structJoint === 'rigid' ? '刚连接（固定）' : '铰连接（可转动）'} · 底座支撑宽：{st.structStable ? '加宽稳固' : '默认宽度'}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
              st.structStable ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {st.structStable ? '安全系数 ≥ 1.0 · 结构稳固' : '待加装斜撑或参数调整'}
          </span>
        </div>

        <div
          className={`p-3 bg-white ${
            hc === 'gt_struct_canvas' ? 'ring-2 ring-inset ring-sky-400' : ''
          }`}
        >
          <svg viewBox="0 0 260 124" className="w-full h-36 bg-slate-50 rounded-lg border border-slate-200">
            <line x1="40" y1="100" x2="220" y2="100" stroke="#94a3b8" strokeWidth="3" />
            <rect x="75" y="25" width="110" height="75" fill="none" stroke="#334155" strokeWidth="3" />
            {st.structHasBrace && (
              <line x1="75" y1="100" x2="185" y2="25" stroke="#0284c7" strokeWidth="3" />
            )}
            <circle cx="75" cy="25" r="5" fill="#0f172a" />
            <text x="64" y="22" fontSize="10" fontWeight="bold" fill="#0f172a">D</text>
            <circle cx="185" cy="25" r="5" fill="#0284c7" stroke="#0f172a" strokeWidth="1.5" />
            <text x="194" y="22" fontSize="10" fontWeight="bold" fill="#0369a1">{nodes[1]}</text>
            <circle cx="75" cy="100" r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
            <text x="63" y="96" fontSize="10" fontWeight="bold" fill="#92400e">{nodes[0]}</text>
            <circle cx="185" cy="100" r="5" fill="#0f172a" />
            <text x="194" y="96" fontSize="10" fontWeight="bold" fill="#0f172a">B</text>
          </svg>
        </div>
      </div>
    );
  }

  // ================= GT: CONTROL =================
  if (category === 'control') {
    const slotsList = st.controlClosed
      ? ['给定量（输入）', '比较器', '控制器', '执行器', '被控对象', '被控量（输出）']
      : ['给定量（输入）', '控制器', '执行器', '被控对象', '被控量（输出）'];
    const targetSlot = st.controlTargetSlot;

    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div
          className={`bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2 ${
            hc === 'gt_control_mode' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/40' : ''
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded border border-sky-400 bg-sky-50 text-sky-900 font-semibold text-[11px]">
              {st.controlClosed ? '闭环控制系统（带反馈）' : '开环控制系统'}
            </span>
            <span className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-700 text-[11px]">
              {st.controlFeedback ? '已勾选反馈通道' : '未连反馈通道'}
            </span>
          </div>
          {hc === 'gt_control_mode' && <PointerHint label="点这里切换/勾选" />}
        </div>

        <div
          className={`p-3 space-y-2.5 bg-white ${
            hc === 'gt_control_slots' ? 'ring-2 ring-inset ring-sky-400 bg-sky-50/20' : ''
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {slotsList.map((slot, idx) => {
              const isTarget = Boolean(targetSlot && slot.includes(targetSlot));
              return (
                <div key={slot} className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-1 rounded border ${
                      isTarget
                        ? 'border-sky-600 bg-sky-100 text-sky-950 font-bold ring-2 ring-amber-400'
                        : st.controlSlotsReady
                          ? 'border-teal-300 bg-teal-50 text-teal-900 font-medium'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {slot}
                  </span>
                  {idx < slotsList.length - 1 && (
                    <span className="text-slate-400">→</span>
                  )}
                </div>
              );
            })}
          </div>
          {st.controlFeedback && (
            <div
              className={`border-t border-dashed border-sky-300 pt-2 text-[11px] flex items-center justify-between ${
                targetSlot === '检测装置' ? 'text-sky-950 font-bold bg-sky-50 p-1.5 rounded' : 'text-sky-800'
              }`}
            >
              <span>← 检测装置（传感器）采集输出并送回比较器</span>
              <span className="font-mono text-[10px]">反馈回路</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= GT: CRAFT =================
  if (category === 'craft') {
    const steps = st.craftSteps || ['1. 划线定位', '2. 锯割下料', '3. 锉削修整'];
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 font-semibold text-slate-700">
          金工 / 木工加工与精密测量仿真台
        </div>
        <div className="p-3 space-y-2.5 bg-white">
          {st.craftCaliperText ? (
            <div
              className={`p-3 rounded-lg border border-sky-200 bg-sky-50/40 space-y-2 ${
                hc === 'gt_craft_caliper' ? 'ring-2 ring-sky-400' : ''
              }`}
            >
              <div className="text-[11px] font-semibold text-slate-700">
                游标卡尺放大读数图（精确度 0.02 mm / 0.05 mm）
              </div>
              <div className="font-mono text-sm font-bold text-sky-800 tabular-nums">
                {st.craftCaliperText}
              </div>
            </div>
          ) : st.craftFocusMode === 'safety' ? (
            <div className="p-3 rounded-lg border-2 border-sky-400 bg-sky-50/30 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                3. 加工安全操作规范（在实验台最下方勾选）
              </div>
              <div className="space-y-1 text-[11px]">
                <div className={`px-2.5 py-1.5 rounded border ${st.craftToolsReady ? 'border-teal-400 bg-teal-50 text-teal-900 font-medium' : 'border-slate-200 bg-white text-slate-700'}`}>
                  {st.craftToolsReady ? '☑' : '☐'} 操作台钻钻孔时必须佩戴护目镜，严禁戴手套
                </div>
                <div className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-slate-500">
                  ☐ （违规选项请勿勾选）戴棉纱手套操作高速旋转台钻
                </div>
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div
                className={`p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1 ${
                  hc === 'gt_craft_steps' ? 'ring-2 ring-sky-400 bg-sky-50/40' : ''
                }`}
              >
                <div className="text-[10px] font-semibold text-slate-500">
                  2. 加工工艺流程图
                </div>
                {steps.map((s) => (
                  <div key={s} className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] text-slate-800">
                    {s}
                  </div>
                ))}
              </div>
              <div
                className={`p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1 ${
                  hc === 'gt_craft_tools' ? 'ring-2 ring-sky-400 bg-sky-50/40' : ''
                }`}
              >
                <div className="text-[10px] font-semibold text-slate-500">选配工量具（每步卡片右侧下拉框）</div>
                <div className="text-[11px] text-slate-700">
                  {st.craftToolsReady
                    ? '已选配：划针/钢直尺、手锯、锉刀、样冲与台钻'
                    : '找到对应工序卡片 → 点击右侧「选配工具」下拉框'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= MATH2 (高二数学·安徽同步) =================
  if (
    category === 'space_vector' ||
    category === 'conic_lab' ||
    category === 'calculus_lab' ||
    category === 'sequence_lab' ||
    category === 'prob_stat_lab'
  ) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div
          className={`bg-indigo-50/70 border-b border-indigo-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
            hc.startsWith('math_') ? 'ring-2 ring-inset ring-indigo-400' : ''
          }`}
        >
          <span className="font-semibold text-indigo-950">
            {st.mathTitle || '高二数学交互实验台'}
          </span>
          {st.mathStatus && (
            <span className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-[11px] font-medium text-indigo-800">
              {st.mathStatus}
            </span>
          )}
        </div>

        <div className="p-3 space-y-2.5 bg-white">
          {st.mathHighlight && (
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-800">
              {st.mathHighlight}
            </div>
          )}

          {st.mathFormula && (
            <div className="px-3 py-2 rounded-lg bg-indigo-50/40 border border-indigo-200 font-mono text-xs font-semibold text-indigo-950 tabular-nums">
              {st.mathFormula}
            </div>
          )}

          {st.mathTerms && st.mathTerms.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {st.mathTerms.map((term) => (
                <div
                  key={term}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-800 tabular-nums"
                >
                  {term}
                </div>
              ))}
            </div>
          )}

          {st.mathSignRows && st.mathSignRows.length > 0 && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-500 px-2.5 py-1">
                <span>区间</span>
                <span>f&apos;(x) 符号</span>
                <span>单调性与极值</span>
              </div>
              {st.mathSignRows.map((row) => (
                <div
                  key={row.interval}
                  className="grid grid-cols-3 px-2.5 py-1.5 border-b last:border-b-0 border-slate-100 text-[11px] tabular-nums"
                >
                  <span className="font-mono text-slate-800">{row.interval}</span>
                  <span className="font-bold text-indigo-700">{row.sign}</span>
                  <span className="text-slate-700">{row.mono}</span>
                </div>
              ))}
            </div>
          )}

          {st.mathPoints && st.mathPoints.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {st.mathPoints.map((pt) => (
                <div
                  key={pt}
                  className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-700 tabular-nums"
                >
                  {pt}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // File manager
  const dirFiles = st.filesInDir || [{ name: '示例文件.txt', kind: 'file' }];
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
      <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`px-2 py-0.5 rounded border text-[11px] ${
            hc === 'btn_file_new'
              ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          新建文件夹 / 文件
        </span>
        <span
          className={`px-2 py-0.5 rounded border text-[11px] ${
            hc === 'btn_file_cut'
              ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          剪切
        </span>
        <span
          className={`px-2 py-0.5 rounded border text-[11px] ${
            hc === 'btn_file_paste'
              ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          粘贴
        </span>
        <span
          className={`px-2 py-0.5 rounded border text-[11px] ${
            hc === 'btn_file_shortcut'
              ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          创建快捷方式
        </span>
        <span
          className={`px-2 py-0.5 rounded border text-[11px] ${
            hc === 'btn_file_props'
              ? 'bg-sky-100 border-sky-500 text-sky-900 font-semibold ring-2 ring-sky-300'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          属性
        </span>
        {hc.startsWith('btn_file_') && <PointerHint label="点这里" />}
      </div>

      {/* Address bar */}
      <div className="px-3 py-1.5 border-b border-slate-200 bg-slate-100/70 flex items-center justify-between text-[11px]">
        <span className="font-mono text-slate-700">
          当前位置：{st.currentPath || 'D:/'}
        </span>
        {st.clipboardNotice && (
          <span className="text-sky-700 font-medium">{st.clipboardNotice}</span>
        )}
      </div>

      <div className="grid sm:grid-cols-3 min-h-[140px]">
        <div
          className={`p-2.5 border-r border-slate-200 bg-slate-50/50 space-y-1 text-[11px] ${
            hc === 'file_tree' ? 'ring-2 ring-inset ring-sky-300 bg-sky-50/40' : ''
          }`}
        >
          <div className="text-[10px] font-semibold text-slate-500">目录导航</div>
          <div className="text-slate-700">D:/</div>
          <div className="pl-2 font-medium text-sky-700">
            └ {(st.currentPath || 'D:/作业资料').replace('D:/', '')}
          </div>
        </div>
        <div
          className={`sm:col-span-2 p-2.5 space-y-1.5 ${
            hc === 'file_list' ? 'ring-2 ring-inset ring-sky-300' : ''
          }`}
        >
          {dirFiles.map((item) => (
            <div
              key={item.name}
              className={`px-2.5 py-1.5 rounded border flex items-center justify-between text-[11px] ${
                st.selectedFile === item.name
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-semibold'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <span>
                {item.kind === 'folder' ? '[文件夹] ' : ''}
                {item.name}
              </span>
              {item.badge && (
                <span className="text-[10px] text-teal-700 font-medium">
                  {item.badge}
                </span>
              )}
            </div>
          ))}
          {st.propsModal && (
            <div className="mt-2 p-2 rounded border border-teal-200 bg-teal-50 text-[11px] text-teal-900">
              属性设置已保存：只读 / 隐藏状态已更新
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
