import type {
  Checkpoint,
  CheckpointResult,
  QuestionStep,
  QuestionType,
} from '../types';

export interface StepGuidanceResult {
  stepIndex: number;
  passed: boolean;
  earnedScore: number;
  maxScore: number;
  feedback: string;
  concreteSteps: string[];
  pitfallTip: string;
  demoTopic: string;
  demoLabel: string;
}

const ALIGN_CN: Record<string, string> = {
  left: '左对齐',
  center: '居中对齐',
  right: '右对齐',
  justify: '两端对齐',
};

const LIST_CN: Record<string, string> = {
  bullet: '项目符号',
  number: '编号列表',
  none: '取消列表',
};

const EXCEL_NUM_FMT_CN: Record<string, string> = {
  general: '常规',
  number2: '数值 (2位小数)',
  percent: '百分比 (%)',
  currency: '货币 (¥)',
};

const CHART_TYPE_CN: Record<string, string> = {
  column: '柱形图',
  line: '折线图',
  pie: '饼图',
};

function buildGuidanceForCheckpoint(
  qType: QuestionType,
  cp: Checkpoint
): {
  concreteSteps: string[];
  pitfallTip: string;
  demoTopic: string;
  demoLabel: string;
} {
  const p = cp.params || {};

  if (qType === 'word') {
    switch (cp.ruleType) {
      case 'word_paragraph_style': {
        const targetDesc =
          typeof p.paragraphIndex === 'number'
            ? `第 ${p.paragraphIndex + 1} 段`
            : typeof p.containsText === 'string'
              ? `包含“${p.containsText}”的那一段`
              : '目标段落';
        const actions: string[] = [];
        if (p.fontFamily) actions.push(`「字体」下拉框选“${p.fontFamily}”`);
        if (p.fontSize) actions.push(`「字号」下拉框选“${p.fontSize}pt”`);
        if (p.color) actions.push(`「字体颜色」选对应颜色（${p.color}）`);
        if (p.bold === true) actions.push('点击「B」加粗按钮（变蓝即生效）');
        if (p.italic === true) actions.push('点击「I」斜体按钮');
        if (p.underline === true) actions.push('点击「U」下划线按钮');
        if (p.align) {
          actions.push(`点击「${ALIGN_CN[String(p.align)] || p.align}」对齐按钮`);
        }
        if (p.lineHeight) actions.push(`「行距」下拉框选“行距 ${p.lineHeight}”`);
        if (typeof p.indent === 'number' && p.indent > 0) {
          actions.push('点击工具栏的「缩进2字符」按钮');
        }
        if (p.listType && p.listType !== 'none') {
          actions.push(
            `点击「${LIST_CN[String(p.listType)] || p.listType}」按钮`
          );
        }

        return {
          concreteSteps: [
            `在右侧白色文档区，用鼠标点击${targetDesc}的文字（段落四周会出现蓝色虚线框，表示已选中）。`,
            actions.length > 0
              ? `保持选中状态，在上方工具栏依次设置：${actions.join('；')}。`
              : '在上方工具栏调整该段落的字体、字号、对齐或行距设置。',
            '设置后右侧文档文字会立即变化，请核对字体、字号和对齐是否和题目完全一致。',
          ],
          pitfallTip:
            '很多同学直接点工具栏却没生效，是因为光标没有先点中需要修改的那一段！请务必先看到目标段落周围出现蓝色选中框。',
          demoTopic: 'word_paragraph_style',
          demoLabel: 'Word 段落格式设置演示',
        };
      }

      case 'word_text_not_contains': {
        const oldWord = String(p.text || '旧词');
        return {
          concreteSteps: [
            '点击右侧 Word 工具栏靠后的「查找替换」按钮，上方会展开蓝底替换栏。',
            `在第一个框“查找内容”中输入「${oldWord}」（注意不要多打空格）。`,
            '在第二个框“替换为”中输入题目要求的新词，然后点击蓝色的「全部替换」按钮。',
          ],
          pitfallTip:
            '一定要点击「全部替换」按钮，确保文档中所有位置都替换干净，且不要前后多输空格。',
          demoTopic: 'word_find_replace',
          demoLabel: 'Word 查找与全部替换演示',
        };
      }

      case 'word_text_contains': {
        const target = String(p.text || '');
        const paraLabel =
          typeof p.paragraphIndex === 'number'
            ? `第 ${p.paragraphIndex + 1} 段`
            : '对应段落';
        return {
          concreteSteps: [
            `在右侧文档中找到${paraLabel}，用鼠标点进文字输入框中。`,
            target
              ? `准确输入或修改文字，确保包含「${target}」。`
              : '按题目要求补充或修改文本内容。',
            '如题目要求添加新段，可点击工具栏「新增段落」按钮后再输入文字。',
          ],
          pitfallTip: '注意核对文字标点与字词不要有错别字或多余空格。',
          demoTopic: 'word_edit_text',
          demoLabel: 'Word 段落文本编辑演示',
        };
      }

      case 'word_table_exists': {
        const rows = Number(p.minRows || 3);
        const cols = Number(p.minCols || 2);
        return {
          concreteSteps: [
            '点击上方工具栏的「插入表格」按钮，打开行列设置弹窗。',
            `将“行数”设为 ${rows}、“列数”设为 ${cols}（注意行和列不要填反），点击「确定插入」。`,
            '在文档下方新出现的表格中，用鼠标依次点击每个格子，输入题目要求的表头和数据。',
          ],
          pitfallTip:
            '“几行几列”最容易填反！横着数是一行（比如 3 行就是上下 3 排），竖着数是一列（2 列就是左右 2 格）。',
          demoTopic: 'word_table',
          demoLabel: 'Word 插入与填写表格演示',
        };
      }

      case 'word_image_exists':
        return {
          concreteSteps: [
            '点击上方工具栏的「插入图片」按钮，打开图片素材弹窗。',
            '选择题目配套的本地图片素材。',
            '按要求填写“替代文本（alt 说明）”并确认图片宽度，点击「插入图片」。',
          ],
          pitfallTip:
            '如果题目要求填写图片说明/替代文本，一定要在弹窗里的“图片说明(alt)”输入框填上对应关键词。',
          demoTopic: 'word_image',
          demoLabel: 'Word 插入图片与设置说明演示',
        };

      case 'word_header_footer':
        return {
          concreteSteps: [
            p.headerContains
              ? `滚动到右侧白色模拟纸张的最顶部，点击虚线框“点击此处编辑页眉...”，输入「${p.headerContains}」。`
              : '滚动到右侧白色模拟纸张的最底部，点击页脚输入框并输入要求文字。',
            p.footerContains
              ? `在页面最底部的页脚虚线输入框中，输入「${p.footerContains}」。`
              : '输入完成后点击页面空白处即可自动保存。',
          ],
          pitfallTip:
            '页眉在白色纸张的最上方虚线区域，页脚在最下方虚线区域，不要误写到正文段落里。',
          demoTopic: 'word_header_footer',
          demoLabel: 'Word 页眉与页脚设置演示',
        };

      case 'word_page_setup':
        return {
          concreteSteps: [
            '点击上方工具栏最右侧的「页面设置」按钮。',
            `在弹窗中设置纸张方向（${p.orientation === 'landscape' ? '横向' : '纵向'}）以及上、下、左、右页边距数值（单位 cm）。`,
            '点击弹窗右下角「应用设置」保存。',
          ],
          pitfallTip: '页边距只需输入数字即可，不需要自己输入“cm”单位字母。',
          demoTopic: 'word_page_setup',
          demoLabel: 'Word 页面设置演示',
        };
    }
  }

  if (qType === 'excel') {
    switch (cp.ruleType) {
      case 'excel_cell_formula': {
        const cellRef = String(p.cell || 'D2').toUpperCase();
        const hintFormula = String(
          p.expectedFormula || p.expectedFormulaPrefix || '=SUM(...)'
        );
        return {
          concreteSteps: [
            `在右侧表格中用鼠标单击单元格 ${cellRef}（确认左上角选区框显示为 ${cellRef}）。`,
            `点击表格上方的「fx」公式输入框（或直接输入），必须以英文等号「=」开头输入公式（如：${hintFormula}）。`,
            '输入完成后按键盘上的「Enter 回车键」确认，单元格会自动算出结果。',
          ],
          pitfallTip:
            'Excel 公式最常出错的原因：① 忘记写开头的等号 =；② 在中文输入法下打了中文括号（）或中文冒号：，请切换英文输入法！',
          demoTopic: 'excel_formula',
          demoLabel: 'Excel 公式与函数输入演示',
        };
      }

      case 'excel_cell_value': {
        const cellRef = String(p.cell || 'A1').toUpperCase();
        return {
          concreteSteps: [
            `用鼠标单击单元格 ${cellRef}，确认左上角选区框显示 ${cellRef}。`,
            `在「fx」输入栏或单元格中直接输入「${p.expectedValue ?? ''}」。`,
            '按键盘「Enter」键确认。',
          ],
          pitfallTip: '输入文字或数字时注意不要带多余空格。',
          demoTopic: 'excel_value',
          demoLabel: 'Excel 单元格输入演示',
        };
      }

      case 'excel_cell_style': {
        const range = String(p.range || p.cell || 'A1');
        const actions: string[] = [];
        if (p.bold === true) actions.push('点击「B」加粗按钮');
        if (p.align) {
          actions.push(`点击「${ALIGN_CN[String(p.align)] || p.align}」对齐按钮`);
        }
        if (p.border === true) actions.push('点击「边框」按钮加上框线');
        if (p.bgColor) actions.push(`「填充色」下拉框选择对应背景色（${p.bgColor}）`);
        if (p.numberFormat) {
          actions.push(
            `「数字格式」下拉框选择「${EXCEL_NUM_FMT_CN[String(p.numberFormat)] || p.numberFormat}」`
          );
        }
        return {
          concreteSteps: [
            `用鼠标按住拖动选中区域 ${range}（更快的方法：直接点击左上角选区框，输入 ${range}）。`,
            actions.length > 0
              ? `保持选区高亮，在上方工具栏点击：${actions.join('；')}。`
              : '保持选区高亮，点击上方工具栏设置对应的字体、填充色、对齐、边框或数字格式。',
          ],
          pitfallTip:
            '如果需要选中一大片区域（如 A1:F10），直接在左上角选区框手动输入区域范围往往比鼠标拖动更不容易漏选。',
          demoTopic: 'excel_style',
          demoLabel: 'Excel 区域选择与格式设置演示',
        };
      }

      case 'excel_merge_exists': {
        const range = String(p.range || 'A1:E1').toUpperCase();
        return {
          concreteSteps: [
            `选中要合并的单元格区域 ${range}：可在表格上拖动，或直接在左上角名称框里输入「${range}」后按回车。`,
            '点击上方工具栏中的「合并后居中」按钮，多个单元格即会合并为一格并居中（再次点击可取消合并）。',
          ],
          pitfallTip:
            '只点一个单元格时“合并”不会生效！必须选中至少 2 个相邻单元格（名称框里带冒号，如 A1:E1）再点「合并后居中」。',
          demoTopic: 'excel_merge',
          demoLabel: 'Excel 合并单元格演示',
        };
      }

      case 'excel_chart_exists': {
        const chartName = CHART_TYPE_CN[String(p.chartType || 'column')] || '统计图';
        return {
          concreteSteps: [
            '点击上方工具栏最右侧的「插入图表」按钮，打开图表配置弹窗。',
            `选择图表类型为「${chartName}」，并按要求填写“图表标题”${p.titleContains ? `（需包含「${p.titleContains}」）` : ''}。`,
            `准确填写“分类标签区域”（如 A2:A5）和“数据区域”（如 ${p.dataRange || 'D2:D5'}），点击「生成图表」。`,
          ],
          pitfallTip:
            '分类标签区域（横轴名称）和数据区域（纵轴数值）的行数必须一致，且区间冒号要用英文冒号。',
          demoTopic: 'excel_chart',
          demoLabel: 'Excel 插入统计图表演示',
        };
      }

      case 'excel_sort_applied': {
        const col = String(p.column || 'D').toUpperCase();
        const dir = p.order === 'desc' ? '降序' : '升序';
        return {
          concreteSteps: [
            `先用鼠标单击要排序的那一列（${col} 列）中的任意一个数据单元格（例如 ${col}3）。`,
            `然后点击上方工具栏的「${dir}」按钮，表格数据就会按 ${col} 列${dir}重新排列。`,
          ],
          pitfallTip:
            '很多同学直接点「升序/降序」却排错了列，因为光标还停留在 A1！请一定先点中你要按哪一列排序的单元格（如 D3）。',
          demoTopic: 'excel_sort',
          demoLabel: 'Excel 数据排序演示',
        };
      }

      case 'excel_filter_applied': {
        const col = String(p.column || 'B').toUpperCase();
        return {
          concreteSteps: [
            `先单击需要筛选的列（${col} 列）中的任意一个单元格（如 ${col}2）。`,
            '点击工具栏的「筛选」按钮，打开筛选弹窗。',
            `输入筛选关键词${p.keywordContains ? `「${p.keywordContains}」` : ''}，点击「应用筛选」。`,
          ],
          pitfallTip: '先选定目标列里的单元格，再点「筛选」，否则筛选会作用到错误的列。',
          demoTopic: 'excel_filter',
          demoLabel: 'Excel 条件筛选演示',
        };
      }
    }
  }

  if (qType === 'web') {
    switch (cp.ruleType) {
      case 'web_file_exists': {
        const fileName = String(p.path || 'style.css');
        return {
          concreteSteps: [
            '在左侧或顶部的网页文件标签栏，点击「+ 新建文件」按钮。',
            `输入完整文件名「${fileName}」（包含扩展名如 .css 或 .html），点击「创建」。`,
          ],
          pitfallTip: '文件名必须连同扩展名（如 .css）一起写对，不能遗漏后缀。',
          demoTopic: 'web_file',
          demoLabel: '网页制作：新建文件演示',
        };
      }

      case 'web_css_rule': {
        const selector = String(p.selector || 'h1');
        const prop = String(p.property || 'color');
        const expected = String(
          p.expectedValue ?? p.valueContains ?? '属性值'
        );
        return {
          concreteSteps: [
            p.file
              ? `点击顶部文件标签切换到「${p.file}」。`
              : '点击顶部文件标签切换到 CSS 文件（或 HTML 文件中的 <style>...</style> 区域）。',
            `在代码编辑区按规范写出 CSS 规则：${selector} { ${prop}: ${expected}; }`,
            '观察右侧「实时页面预览」，确认样式变化已生效。',
          ],
          pitfallTip:
            'CSS 代码中大括号 { }、冒号 : 和结尾分号 ; 都必须使用英文半角符号，属性名不能拼写错误。',
          demoTopic: 'web_css',
          demoLabel: '网页制作：编写 CSS 样式演示',
        };
      }

      default: {
        const tag = String(p.tag || '');
        return {
          concreteSteps: [
            `在文件标签栏选中目标文件（通常为 ${String(p.file || 'index.html')}）。`,
            tag
              ? `可直接点击工具栏快捷代码按钮（如 + ${tag}）插入模板，再将标签内的文字、属性（如 src/href/alt）改成题目要求。`
              : '在代码编辑区 <body>...</body> 内补充或修改对应的 HTML 标签与属性。',
            '查看右侧「实时页面预览」区，确认网页排版和内容无误。',
          ],
          pitfallTip:
            'HTML 标签要成对闭合（如 <h1>...</h1>），属性值请用英文双引号 "..." 包裹。',
          demoTopic: 'web_html',
          demoLabel: '网页制作：编写 HTML 标签演示',
        };
      }
    }
  }

  if (qType === 'python') {
    switch (cp.ruleType) {
      case 'python_syntax_valid':
        return {
          concreteSteps: [
            '检查左侧代码编辑区中每一行的英文冒号（if / for / while / def 末尾都需要冒号 :）。',
            '检查同一代码块下的缩进是否对齐（统一使用 4 个空格，不要混用 Tab 和空格）。',
            '确认所有括号 ()、引号 "" 和逗号都是英文半角符号，点击「运行代码」确认没有红色报错。',
          ],
          pitfallTip:
            'Python 最容易报 SyntaxError 或 IndentationError：忘记写行尾冒号、中文括号或缩进不对齐！',
          demoTopic: 'python_io',
          demoLabel: 'Python 语法与输入输出演示',
        };

      case 'python_code_contains': {
        const pats = Array.isArray(p.patterns)
          ? p.patterns.join('、')
          : String(p.pattern || '关键语句');
        const isFuncOrList = /def |append|\[|sum\(|len\(/.test(pats);
        return {
          concreteSteps: [
            `按题目要求在代码编辑器中正确写出关键语句或结构（需包含：${pats}）。`,
            '可以点击编辑区上方工具栏的快捷模板按钮（如 input / for / if / def）快速生成语法框架，再修改变量和条件。',
            '编写完成后先点「运行代码」观察右侧输出区是否符合预期。',
          ],
          pitfallTip:
            '使用 input() 读入整数或小数做计算时，一定要用 int(input()) 或 float(input()) 进行类型转换，否则字符串无法直接做数学运算。',
          demoTopic: isFuncOrList ? 'python_func_list' : 'python_branch_loop',
          demoLabel: isFuncOrList
            ? 'Python 列表与自定义函数演示'
            : 'Python 分支与循环结构演示',
        };
      }

      default:
        return {
          concreteSteps: [
            '仔细核对题目给出的输入格式与输出格式（注意是否有多余提示文字，例如 input() 内不要随便放多余提示语）。',
            '在右侧「自定义输入 (stdin)」框填入题目测试数据，点击「运行代码」，对比实际输出与题目要求是否完全一致。',
            '确认边界情况（如 0、负数、相等条件）也都能算出正确结果。',
          ],
          pitfallTip:
            '自动判分时会直接比较程序 print() 输出的内容！写 input() 时括号里保持为空（即 input()），不要写 input("请输入：")，否则会把提示语一起输出导致比对失败。',
          demoTopic: 'python_branch_loop',
          demoLabel: 'Python 程序运行调试与判分演示',
        };
    }
  }

  if (qType === 'database') {
    switch (cp.ruleType) {
      case 'sql_code_contains': {
        const pats = Array.isArray(p.patterns)
          ? p.patterns.join('、')
          : String(p.pattern || 'SQL 关键字');
        const isDml = /insert|update|delete/i.test(pats);
        const isAgg = /count|avg|sum|max|min|group by/i.test(pats);
        return {
          concreteSteps: [
            '先在左侧「数据表结构预览」查看数据表名称和每一列的准确字段名（注意大小写和拼写）。',
            `在右侧 SQL 编辑区写出符合规范的 SQL 语句（需包含：${pats}），也可点击工具栏常用 SQL 模板快捷插入。`,
            '点击「执行 SQL」按钮，确认下方结果预览不报语法错误。',
          ],
          pitfallTip:
            'SQL 中的字符串条件必须使用英文单引号（例如 WHERE class_name = \'高一(1)班\'），不能用中文引号。',
          demoTopic: isDml ? 'sql_dml' : isAgg ? 'sql_aggregate' : 'sql_select',
          demoLabel: isDml
            ? 'SQL 增删改操作演示'
            : isAgg
              ? 'SQL 聚合与分组统计演示'
              : 'SQL SELECT 查询与排序演示',
        };
      }

      case 'sql_table_state':
        return {
          concreteSteps: [
            '在左侧查看目标表的现有字段顺序与当前记录内容。',
            '按题目要求编写 INSERT / UPDATE / DELETE 语句（修改或删除前务必加上准确的 WHERE 条件！）。',
            '点击「执行 SQL」，然后切换到左侧对应数据表确认记录条数和字段值已按要求变化。',
          ],
          pitfallTip:
            '执行 UPDATE 或 DELETE 时如果漏掉 WHERE 条件，会导致整张表所有数据都被修改或清空！',
          demoTopic: 'sql_dml',
          demoLabel: 'SQL 数据插入、更新与删除演示',
        };

      default:
        return {
          concreteSteps: [
            '检查 SELECT 后指定的列名顺序是否与题目要求一致（如果是统计题，注意使用 COUNT / AVG / SUM / MAX / MIN 函数）。',
            '核对 FROM 表名、WHERE 筛选条件以及 ORDER BY 排序方向（ASC 升序 / DESC 降序）。',
            '点击「执行 SQL」，核对下方「查询结果预览」表格中的列名与每一行数据是否正确。',
          ],
          pitfallTip:
            '多条语句时系统只取最后一条 SELECT 的结果进行展示与判分，请确保最后的 SELECT 查询输出了题目要求的列。',
          demoTopic: 'sql_select',
          demoLabel: 'SQL 查询与结果验证演示',
        };
    }
  }

  if (qType === 'sketch3view') {
    const viewNameMap: Record<string, string> = {
      front: '主视图（长 × 高）',
      top: '俯视图（长 × 宽）',
      left: '左视图（宽 × 高）',
    };
    const styleNameMap: Record<string, string> = {
      solid: '粗实线（可见轮廓）',
      dashed: '虚线（不可见轮廓）',
      center: '细点画线（对称轴线）',
    };
    switch (cp.ruleType) {
      case 'sketch_dimension_match':
        return {
          concreteSteps: [
            `在右侧画板右下方的「尺寸标注与已画图线清单」卡片中找到对应标注输入框（参考 ${viewNameMap[String(p.view || 'front')] || '目标视图'}）。`,
            `填入准确尺寸数值（如 ${String(p.expectedValue || '')}，单位默认 mm 可直接填数字）。`,
          ],
          pitfallTip:
            '三视图尺寸标注遵循“长对正、高平齐、宽相等”：主视图反映长和高，俯视图反映长和宽，左视图反映高和宽。',
          demoTopic: 'sketch_3view',
          demoLabel: '三视图补线与尺寸标注演示',
        };
      case 'sketch_line_not_exists':
        return {
          concreteSteps: [
            '点击画板上方工具栏的「橡皮擦」按钮，再点击多余的蓝色自绘线段即可将其删除。',
            `对照三视图投影关系，检查「${viewNameMap[String(p.view || 'front')] || '目标视图'}」坐标 (${p.x1},${p.y1})-(${p.x2},${p.y2}) 是否多画了不存在的轮廓线。`,
          ],
          pitfallTip: '只有实体棱线、孔槽边界或轴线才需要绘制，多余辅助线请用「橡皮擦」或右下角删除按钮清除。',
          demoTopic: 'sketch_hidden_line',
          demoLabel: '三视图虚实线规范演示',
        };
      default: {
        const viewStr = viewNameMap[String(p.view || 'front')] || '目标视图';
        const styleStr = styleNameMap[String(p.style || 'solid')] || '粗实线（可见轮廓）';
        return {
          concreteSteps: [
            `确认顶部工具栏激活「画线工具」，并选中线型「${styleStr}」。`,
            `在「${viewStr}」网格中，依次点击起点网格坐标 (${p.x1 ?? '?'},${p.y1 ?? '?'}) 和终点网格坐标 (${p.x2 ?? '?'},${p.y2 ?? '?'}) 连成直线。`,
            '对照“长对正、高平齐、宽相等”投影对齐参考线，核对起止坐标是否与其他视图对齐。',
          ],
          pitfallTip:
            p.style === 'dashed'
              ? '被遮挡看不见的内部孔洞或凹槽轮廓线，必须切换成「虚线（不可见轮廓）」再绘制，不能画成粗实线！'
              : '画错线段时点击工具栏「撤销」或切换「橡皮擦」点击该线段即可重新绘制。',
          demoTopic: p.style === 'dashed' ? 'sketch_hidden_line' : 'sketch_3view',
          demoLabel:
            p.style === 'dashed' ? '三视图不可见虚线绘制演示' : '三视图长对正高平齐补线演示',
        };
      }
    }
  }

  if (qType === 'circuit') {
    switch (cp.ruleType) {
      case 'circuit_wire_connected':
        return {
          concreteSteps: [
            `在右侧电路实验台，找到器件引脚「${String(p.from || '')}」并鼠标点击选中（引脚会高亮）。`,
            `接着点击目标器件引脚「${String(p.to || '')}」，系统即自动拉出一段导线连接两端。`,
            '如连错导线，可直接点击导线或对应连线标签上的删除图标移除重连。',
          ],
          pitfallTip:
            '连线时必须点中元件圆点引脚（例如 vcc.out、r1.a），不能把电源 VCC 和 GND 直接短接在一起。',
          demoTopic: 'circuit_wiring',
          demoLabel: '电子控制电路连线演示',
        };
      case 'circuit_component_value':
        return {
          concreteSteps: [
            `在右侧电路板中单击选中对应元件（${String(p.componentId || '目标元件')}），或在下方「元件参数调节」面板找到它。`,
            '按题目要求修改其参数值（如阈值或电阻参数）或点击切换开关「闭合/断开」状态。',
          ],
          pitfallTip: '修改传感器阈值或开关状态后，记得打开电源总开关观察负载反应。',
          demoTopic: 'circuit_sensor_switch',
          demoLabel: '传感器阈值与开关调试演示',
        };
      default:
        return {
          concreteSteps: [
            '先确认上方「电源总开关」已点击开启（显示已通电）。',
            '拖动左侧「环境仿真滑块」（光照强度 % / 环境温度 ℃）模拟题目测试条件。',
            '观察 LED 指示灯、蜂鸣器或继电器状态是否按控制逻辑正确亮起/动作。',
          ],
          pitfallTip:
            '若通电后负载不动作，常见原因是：① 回路未回到 GND 接地端；② NPN 三极管基极 B 未接控制信号或发射极 E 未接地；③ 手动开关未闭合。',
          demoTopic: 'circuit_sensor_switch',
          demoLabel: '电子控制回路通电调试演示',
        };
    }
  }

  if (qType === 'structure') {
    switch (cp.ruleType) {
      case 'structure_joint_style':
        return {
          concreteSteps: [
            `在右侧结构实验台控制栏，将「节点连接方式」设置为「${p.jointType === 'rigid' ? '刚连接' : '铰连接'}」。`,
            typeof p.minBaseWidth === 'number'
              ? `拖动「底座支撑宽度」滑块，使支撑宽度不小于 ${p.minBaseWidth} mm。`
              : '根据稳定性要求适当调宽支撑面宽度。',
          ],
          pitfallTip: '增大底座支撑面宽度可以显著提高结构抗倾倒能力（稳定性）。',
          demoTopic: 'structure_triangle',
          demoLabel: '结构稳定性与连接方式演示',
        };
      default:
        return {
          concreteSteps: [
            '在右侧材料选择栏选好杆件材料（木材 / 铝合金 / 钢材）。',
            '在结构网格上依次点击两个节点（如 A 与 C）添加斜撑杆件，构成稳定的三角形结构。',
            '点击「施加测试载荷」查看安全系数（需 ≥ 1.0）与实时受力状态。',
          ],
          pitfallTip:
            '四边形框架在受压时容易发生平行四边形变形失稳，必须连接对角线将其拆分为两个三角形！',
          demoTopic: 'structure_triangle',
          demoLabel: '结构加斜撑与抗压测试演示',
        };
    }
  }

  if (qType === 'control') {
    switch (cp.ruleType) {
      case 'control_mode_match':
        return {
          concreteSteps: [
            `在右侧控制框图编辑器上方，点击切换控制类型为「${p.expectedMode === 'closed' ? '闭环控制' : '开环控制'}」。`,
            '判断依据：如果输出量需要通过检测装置反过来影响输入对比（有反馈），选闭环；否则选开环。',
          ],
          pitfallTip: '定时控制、普通开关灯控制属于开环控制；恒温空调、自动水位控制属于闭环控制。',
          demoTopic: 'control_closed_loop',
          demoLabel: '开环与闭环控制框图演示',
        };
      case 'control_feedback_valid':
        return {
          concreteSteps: [
            '将控制类型切换为「闭环控制」。',
            '打开「连接检测反馈通道」开关，确保图上出现从输出端回到比较器的反馈箭头。',
            '在最下方「检测装置（传感器）」方框中选入对应的测量传感器。',
          ],
          pitfallTip: '闭环控制系统必须同时具备“比较器 + 反馈连线 + 检测装置”三要素。',
          demoTopic: 'control_closed_loop',
          demoLabel: '闭环反馈通道搭建演示',
        };
      default:
        return {
          concreteSteps: [
            `在右侧框图中找到目标方框（如「${String(p.slot || '控制器')}」），点击该方框下拉菜单或候选标签进行指派。`,
            '理清“给定量 → 控制器 → 执行器 → 被控对象 → 被控量”的信号流向后再确认选择。',
          ],
          pitfallTip: '最常混淆的是「控制器」和「执行器」：大脑/芯片/电路板做决策是控制器；真正出力动作的电机/阀门/加热棒是执行器！',
          demoTopic: 'control_closed_loop',
          demoLabel: '控制系统各环节识别与填图演示',
        };
    }
  }

  if (qType === 'craft') {
    switch (cp.ruleType) {
      case 'craft_order_before':
        return {
          concreteSteps: [
            '从右侧「待选工序池」点击所需工序将其加入「加工工艺流程图」，或点击工序卡片上的「↑ / ↓」按钮调整先后顺序。',
            p.stepA && p.stepB
              ? `务必确保「${String(p.stepA)}」排在「${String(p.stepB)}」之前。`
              : '遵循金工/木工加工一般流程：划线 → 锯割/钻孔 → 锉削打磨 → 装配表面处理。',
          ],
          pitfallTip: '金工加工必须先“划线”定位再“锯割/钻孔”，最后才进行“锉削打磨”和表面涂饰。',
          demoTopic: 'craft_metal_order',
          demoLabel: '金工/木工工艺流程排序演示',
        };
      case 'craft_tool_match':
        return {
          concreteSteps: [
            `在已排好的工艺卡片中找到「${String(p.step || '目标工序')}」。`,
            `点击该卡片右侧的「选配工具」下拉框，选择正确工量具（${String(p.expectedTool || '对应工具')}）。`,
          ],
          pitfallTip: '样冲用于钻孔前冲眼定位；钢直尺/角尺用于划线检查；台虎钳用于夹持工件。',
          demoTopic: 'craft_metal_order',
          demoLabel: '加工工序与工量具选配演示',
        };
      case 'craft_safety_checked':
        return {
          concreteSteps: [
            '在右侧下方「加工安全操作规范」勾选区，仔细辨别每一条安全守则。',
            '勾选所有正确规范操作，取消勾选违规操作（如台钻钻孔时戴棉纱手套属于严重违规！）。',
          ],
          pitfallTip: '台钻钻孔时严禁戴手套，防止旋转的钻头卷入衣物或手套伤手！',
          demoTopic: 'craft_metal_order',
          demoLabel: '通用技术加工安全规范要点演示',
        };
      default:
        return {
          concreteSteps: [
            '观察右侧「游标卡尺放大读数图」：先读主尺在游标零刻度线左侧的整毫米数。',
            '再数游标尺上第几条刻度线与主尺刻度线完全对齐（20分度每格 0.05mm，50分度每格 0.02mm）。',
            '将“主尺整数 + 游标小数”相加后填入「测量读数 (mm)」输入框（保留两位小数）。',
          ],
          pitfallTip: '读主尺时看的是“游标零刻度线左边最近的一条主尺整毫米刻度”，不要看成游标尺左端边缘！',
          demoTopic: 'craft_caliper_read',
          demoLabel: '游标卡尺精密读数方法演示',
        };
    }
  }

  if (qType === 'space_vector') {
    switch (cp.ruleType) {
      case 'space_origin_axes':
        return {
          concreteSteps: [
            '观察右侧三维线框图，找出有三条两两互相垂直棱相交的顶点作为原点 O。',
            '在「建立空间直角坐标系」栏分别选定原点 O 及 x 轴、y 轴、z 轴对应的棱方向（如 AB、AD、AP）。',
          ],
          pitfallTip: '三条坐标轴方向必须两两互相垂直（不能选斜棱作为直角坐标轴）。',
          demoTopic: 'math2_space_vector',
          demoLabel: '空间直角坐标系建系与法向量求解演示',
        };
      case 'space_point_coord':
        return {
          concreteSteps: [
            `以你选定的原点 O 为 (0,0,0)，按 x/y/z 轴方向正负分别量出点 ${String(p.pointLabel || '')} 的分量。`,
            '若该点为某条棱的中点，可使用中点坐标公式 ((x1+x2)/2, (y1+y2)/2, (z1+z2)/2) 填入（支持分数如 1/2）。',
          ],
          pitfallTip: '注意坐标轴正方向若选在反方向（如 DA vs AD），对应坐标符号也会取反！',
          demoTopic: 'math2_space_vector',
          demoLabel: '空间点坐标定位演示',
        };
      case 'space_vector_value':
        return {
          concreteSteps: [
            p.kind === 'normal'
              ? '设法向量 n=(x,y,z)，列方程组 n·v1=0 且 n·v2=0（其中 v1, v2 为平面内两条不共线向量）。'
              : `计算向量 ${String(p.vectorKey || '')} = 终点坐标 - 起点坐标。`,
            '对法向量任取一个非零分量赋简单整数（如令 x=1 或 z=1），解出另外两个分量并填入工作台。',
          ],
          pitfallTip: '法向量有无穷多个（互为非零共线向量），任取一组最简整数即可，切勿填零向量 (0,0,0)。',
          demoTopic: 'math2_space_vector',
          demoLabel: '平面法向量待定系数求解演示',
        };
      default:
        return {
          concreteSteps: [
            '核对所求角类型：异面直线角 cosθ = |u·v|/(|u||v|)；线面角 sinθ = |u·n|/(|u||n|)；点面距 d = |AP·n|/|n|。',
            '在结果栏可输入带根号的简化形式，如 sqrt(2)/2 或 √2/2（系统支持数学等价自动判定）。',
          ],
          pitfallTip: '直线与平面所成角求的是正弦值 sinθ = |cos<u,n>|，不要与 cosθ 混淆！',
          demoTopic: 'math2_space_vector',
          demoLabel: '空间角与距离计算演示',
        };
    }
  }

  if (qType === 'conic_lab') {
    switch (cp.ruleType) {
      case 'conic_mark_points':
        return {
          concreteSteps: [
            '根据题目给定的长轴/焦距/准线条件求出焦点或顶点坐标。',
            '直接在右侧「平面直角坐标系」网格上点击对应的整数或半整数坐标点，完成关键点标点。',
          ],
          pitfallTip: '点击坐标系时注意核对下方已标点列表中的 (x, y) 坐标数值，点错可点击移除。',
          demoTopic: 'math2_conic_lab',
          demoLabel: '圆锥曲线关键点标记与性质探究演示',
        };
      case 'conic_geometry_params':
        return {
          concreteSteps: [
            '核对曲线类型与焦点所在坐标轴（x 轴还是 y 轴），理清椭圆 a²=b²+c²、双曲线 c²=a²+b²、抛物线 p 的几何关系。',
            '在右侧参数栏依次填入 a、b、c、离心率 e 或准线/渐近线斜率（根号可写 sqrt(3)）。',
          ],
          pitfallTip: '椭圆是 a²=b²+c²（a 最大，e<1），双曲线是 c²=a²+b²（c 最大，e>1），切勿记混！',
          demoTopic: 'math2_conic_lab',
          demoLabel: '圆锥曲线基本量 a,b,c,e 关系演示',
        };
      case 'conic_standard_equation':
        return {
          concreteSteps: [
            '确定标准方程模板（椭圆加号连接，双曲线减号连接，焦点所在轴决定 x²/y² 分母谁对应 a²）。',
            '在「标准方程」栏输入合法等式（如 x^2/4 + y^2/3 = 1 或 y^2 = 4x）。',
          ],
          pitfallTip: '一定要写出包含“=”的完整方程（例如 x^2/4 + y^2/3 = 1），不要只写左半边。',
          demoTopic: 'math2_conic_lab',
          demoLabel: '圆锥曲线标准方程输入规范演示',
        };
      default:
        return {
          concreteSteps: [
            '将直线方程与曲线方程联立消去 y（或 x）化为一元二次方程 Ax²+Bx+C=0。',
            '先算判别式 Δ=B²-4AC，再用弦长公式 |AB|=√(1+k²)·√Δ/|A| 填入结果。',
          ],
          pitfallTip: '计算弦长时千万不要忘记乘以系数 √(1+k²)！',
          demoTopic: 'math2_conic_lab',
          demoLabel: '直线与圆锥曲线联立及弦长计算演示',
        };
    }
  }

  if (qType === 'calculus_lab') {
    switch (cp.ruleType) {
      case 'calculus_derivative':
        return {
          concreteSteps: [
            '先求导函数 f\'(x) 并填入框中（如 3x^2 - 3），支持幂函数 x^n、指数 e^x 与对数 ln(x) 写法。',
            '解方程 f\'(x)=0 得到驻点（若有多个驻点请用英文逗号分隔，如 -1, 1），并注意定义域限制（如 x>0）。',
          ],
          pitfallTip: '填写多个驻点时请用逗号隔开（如 -1, 1），不要遗漏定义域检验。',
          demoTopic: 'math2_calculus_lab',
          demoLabel: '导数求解与驻点分析演示',
        };
      case 'calculus_sign_table':
        return {
          concreteSteps: [
            '在各个被驻点分割开的子区间内任取一个试探值代入 f\'(x)（也可以拖动右侧图像「切线试探滑块」观察切线斜率正负）。',
            '在「导数符号与单调性表」中逐行选择 f\'(x) 符号（+ / -）以及对应单调箭头（↗ / ↘）。',
          ],
          pitfallTip: '导数正（f\'>0）对应单调递增（↗），导数负（f\'<0）对应单调递减（↘）。',
          demoTopic: 'math2_calculus_lab',
          demoLabel: '导数正负符号表填写演示',
        };
      case 'calculus_tangent_line':
        return {
          concreteSteps: [
            '确定切点横坐标 x0，计算切点纵坐标 y0=f(x0) 及切线斜率 k=f\'(x0)。',
            '用点斜式 y - y0 = k(x - x0) 整理后在切线方程框中输入完整方程（如 y = 9x - 14）。',
          ],
          pitfallTip: '切线方程必须包含等号（如 y = 9x - 14），不能只写斜率。',
          demoTopic: 'math2_calculus_lab',
          demoLabel: '导数几何意义与切线方程求解演示',
        };
      default:
        return {
          concreteSteps: [
            '由左正右负确定极大值点，左负右正确定极小值点，分别算出极值填入。',
            '求闭区间 [a, b] 最值时，必须把极值与区间两个端点值 f(a)、f(b) 一起比较大小！',
          ],
          pitfallTip: '闭区间上的最大值不一定就是极大值，务必代入两端点验证对比。',
          demoTopic: 'math2_calculus_lab',
          demoLabel: '函数极值与闭区间最值比较演示',
        };
    }
  }

  if (qType === 'sequence_lab') {
    switch (cp.ruleType) {
      case 'sequence_first_terms':
        return {
          concreteSteps: [
            '依据已知首项 a_1 与递推公式，逐项向右代入算出 a_1, a_2, a_3, a_4 填入网格。',
            '对照相邻项的差值 (a_{n+1}-a_n) 与比值 (a_{n+1}/a_n) 观察数列变化规律。',
          ],
          pitfallTip: '算错一项会让后续多项连续偏离，先确保前 4 项运算零失误。',
          demoTopic: 'math2_sequence_lab',
          demoLabel: '数列前几项试算与递推洞察演示',
        };
      case 'sequence_method_transform':
        return {
          concreteSteps: [
            '根据递推结构选择对应推导方法（如 a_{n+1}=pa_n+q 选「构造等比数列法」，a_{n+1}-a_n=f(n) 选「累加法」）。',
            '在辅助构造变换栏写清关键变形关系（如 a_{n+1}+1 = 2(a_n+1)）。',
          ],
          pitfallTip: '使用构造等比法时要同时说明添加的常数与新等比数列的公比。',
          demoTopic: 'math2_sequence_lab',
          demoLabel: '递推数列构造通项方法演示',
        };
      case 'sequence_general_term':
        return {
          concreteSteps: [
            '将推导所得的通项公式 a_n 用含 n 的代数式填入输入框（如 2^n - 1）。',
            '建议代回 n=1, 2, 3 检验算出的值是否与第 1 步前几项完全一致。',
          ],
          pitfallTip: '请务必使用小写字母 n 表示项数，幂运算写为 2^n 或 2^(n-1)。',
          demoTopic: 'math2_sequence_lab',
          demoLabel: '数列通项公式验证方法演示',
        };
      default:
        return {
          concreteSteps: [
            '先在「求和方法选择」下拉框选出匹配结构的方法（如等差+等比选分组求和，n·2^n 选错位相减，1/[n(n+1)] 选裂项相消）。',
            '在「前 n 项和 S_n」栏填入化简后的表达式，可代入 n=1 检验是否等于 a_1、n=2 是否等于 a_1+a_2！',
          ],
          pitfallTip: '检查 S_n 最有效的妙招：令 n=1 看是否等于 a_1，令 n=2 看是否等于 a_1+a_2！',
          demoTopic: 'math2_sequence_lab',
          demoLabel: '数列典型求和方法与验算技巧演示',
        };
    }
  }

  if (qType === 'prob_stat_lab') {
    switch (cp.ruleType) {
      case 'prob_dist_sum_one':
        return {
          concreteSteps: [
            '先理清随机变量 X 的全部可能取值，再分别利用独立重复试验、超几何或古典概型算出每一项的概率。',
            '在分布列表格逐列填入分数或小数（如 1/8），确认上方「概率和 ∑P_i」指示条严格显示为 1.0000。',
          ],
          pitfallTip: '二项分布 P(X=k) 切忌漏掉组合数 C(n,k)；分布列所有概率和必须严格等于 1。',
          demoTopic: 'math2_prob_stat_lab',
          demoLabel: '离散型随机变量分布列构建演示',
        };
      case 'prob_expectation_variance':
        return {
          concreteSteps: [
            '期望公式 E(X) = ∑ x_i·p_i（若是二项分布 X~B(n,p) 可直接用 E(X)=np）。',
            '方差公式 D(X) = ∑ (x_i - E(X))²·p_i（或二项分布 D(X)=np(1-p)），可填分数如 3/2、3/4。',
          ],
          pitfallTip: '注意方差公式也可以用 D(X) = E(X²) - [E(X)]² 简化运算。',
          demoTopic: 'math2_prob_stat_lab',
          demoLabel: '数学期望与方差求解演示',
        };
      case 'stat_linear_regression':
        return {
          concreteSteps: [
            '先求样本平均值 x̄ 与 ȳ，再利用最小二乘法公式计算斜率 b̂ 与截距 â = ȳ - b̂x̄。',
            '在回归方程栏输入完整方程（如 y = 2.1x + 0.7），并将目标 x 代入方程求预测值 ŷ。',
          ],
          pitfallTip: '经验回归直线必定经过样本中心点 (x̄, ȳ)，算完可把 x̄ 代入看是否正好得到 ȳ。',
          demoTopic: 'math2_prob_stat_lab',
          demoLabel: '一元线性回归方程与散点拟合演示',
        };
      default:
        return {
          concreteSteps: [
            '根据 2×2 列联表数据套用公式 χ² = n(ad-bc)² / [(a+b)(c+d)(a+c)(b+d)] 计算 χ² 数值。',
            '将 χ² 与临界值（3.841 对应 95%，6.635 对应 99%）对比并选定独立性检验结论。',
          ],
          pitfallTip: '算 χ² 时注意分母是四个边缘和（行和与列和）的乘积，样本总数 n = a+b+c+d。',
          demoTopic: 'math2_prob_stat_lab',
          demoLabel: '2×2 列联表独立性检验 χ² 演示',
        };
    }
  }

  // File management
  if (cp.ruleType === 'file_exists') {
    if (p.itemType === 'shortcut') {
      return {
        concreteSteps: [
          '在右侧文件列表中，单击选中需要创建快捷方式的源文件（变成蓝色高亮）。',
          '点击上方工具栏的「创建快捷方式」按钮。',
          `若题目要求放在指定目录或特定名称（${String(p.path || '')}），可使用「剪切」→ 切换到目标文件夹 →「粘贴」，再点「重命名」。`,
        ],
        pitfallTip: '快捷方式文件通常以 .lnk 结尾，创建后注意核对它所在的目标文件夹路径是否正确。',
        demoTopic: 'file_shortcut',
        demoLabel: '文件管理：创建快捷方式演示',
      };
    }

    if (typeof p.readOnly === 'boolean' || typeof p.hidden === 'boolean') {
      const attrs: string[] = [];
      if (p.readOnly) attrs.push('勾选“只读”');
      if (p.hidden) attrs.push('勾选“隐藏”');
      return {
        concreteSteps: [
          `在左侧「目录导航」打开文件所在文件夹，单击选中目标文件（${String(p.path || '')}）。`,
          '点击上方工具栏的「属性」按钮。',
          `在弹窗中${attrs.join('、') || '调整只读/隐藏属性'}，点击「保存属性」。`,
        ],
        pitfallTip:
          '设置“隐藏”属性后，如果取消勾选地址栏右侧的“显示隐藏项目”，文件就会看不见，这是正常现象。',
        demoTopic: 'file_properties',
        demoLabel: '文件管理：设置文件属性演示',
      };
    }

    const isFolder = p.itemType === 'folder';
    return {
      concreteSteps: [
        '先在左侧「目录导航」点击进入题目指定的上级文件夹（核对上方地址栏路径是否正确）。',
        `点击工具栏「${isFolder ? '新建文件夹' : '新建文件'}」按钮（若是移动/复制来的文件，则先去原文件夹「复制/剪切」再过来「粘贴」）。`,
        `核对名称及扩展名是否与题目要求的「${String(p.path || '')}」完全一致。`,
      ],
      pitfallTip:
        '新建文件/文件夹前，一定要先看上方灰色地址栏确认自己当前所在的文件夹位置！',
      demoTopic: 'file_create',
      demoLabel: '文件管理：新建/移动文件与文件夹演示',
    };
  }

  // file_not_exists (moved, renamed, or deleted)
  return {
    concreteSteps: [
      `在左侧「目录导航」进入原路径所在文件夹，找到「${String(p.path || '')}」并单击选中。`,
      '如果是「移动」：点击工具栏「剪切」→ 左侧切换到目标文件夹 → 点击「粘贴」。',
      '如果是「重命名」点击「重命名」；如果是「删除」则点击最右侧红色「删除」按钮。',
    ],
    pitfallTip:
      '移动文件必须使用「剪切 + 粘贴」（不要用复制，否则原位置还会留着文件导致扣分）。',
    demoTopic: 'file_move_copy',
    demoLabel: '文件管理：移动、重命名与删除演示',
  };
}

export function buildStepGuidance(
  qType: QuestionType,
  steps: QuestionStep[],
  checkpoints: Checkpoint[],
  checkpointResults: CheckpointResult[],
  touched: boolean
): StepGuidanceResult[] {
  const resultMap = new Map(checkpointResults.map((r) => [r.checkpointId, r]));
  const sortedSteps = [...steps].sort((a, b) => a.index - b.index);

  return sortedSteps.map((step) => {
    const stepCps = checkpoints.filter((c) => c.stepIndex === step.index);
    if (stepCps.length === 0) {
      return {
        stepIndex: step.index,
        passed: touched,
        earnedScore: touched ? step.score : 0,
        maxScore: step.score,
        feedback: touched
          ? '已检测到操作记录。'
          : '请按本步要求在右侧模拟环境中完成操作。',
        concreteSteps: step.hint
          ? [step.hint]
          : ['请仔细阅读本步任务要求，在右侧模拟器工具栏找到对应功能完成操作。'],
        pitfallTip: '操作完成后可继续下一步或点击「检查这一步」确认结果。',
        demoTopic:
          qType === 'word'
            ? 'word_paragraph_style'
            : qType === 'excel'
              ? 'excel_formula'
              : qType === 'web'
                ? 'web_html'
                : qType === 'python'
                  ? 'python_io'
                  : qType === 'database'
                    ? 'sql_select'
                    : qType === 'sketch3view'
                      ? 'sketch_3view'
                      : qType === 'circuit'
                        ? 'circuit_wiring'
                        : qType === 'structure'
                          ? 'structure_triangle'
                          : qType === 'control'
                            ? 'control_closed_loop'
                            : qType === 'craft'
                              ? 'craft_metal_order'
                              : qType === 'space_vector'
                                ? 'math2_space_vector'
                                : qType === 'conic_lab'
                                  ? 'math2_conic_lab'
                                  : qType === 'calculus_lab'
                                    ? 'math2_calculus_lab'
                                    : qType === 'sequence_lab'
                                      ? 'math2_sequence_lab'
                                      : qType === 'prob_stat_lab'
                                        ? 'math2_prob_stat_lab'
                                        : 'file_create',
        demoLabel: '操作演示指南',
      };
    }

    const cpOutcomes = stepCps.map((cp) => ({
      cp,
      res: resultMap.get(cp.id),
    }));
    const failed = cpOutcomes.filter((x) => !x.res?.passed);
    const earned = cpOutcomes.reduce(
      (sum, x) => sum + (x.res?.earnedScore || 0),
      0
    );
    const maxScore = cpOutcomes.reduce((sum, x) => sum + x.cp.score, 0);
    const passed = failed.length === 0;

    if (passed) {
      return {
        stepIndex: step.index,
        passed: true,
        earnedScore: earned,
        maxScore,
        feedback:
          cpOutcomes
            .map((x) => x.res?.feedback)
            .filter(Boolean)
            .join(' ') || '本步操作已正确完成！',
        concreteSteps: [],
        pitfallTip: '',
        demoTopic: '',
        demoLabel: '',
      };
    }

    // Merge guidance from the first failing checkpoint of this step (plus custom hint if helpful)
    const primaryFail = failed[0];
    const guidance = buildGuidanceForCheckpoint(qType, primaryFail.cp);
    const combinedFeedback = failed
      .map((f) => f.res?.feedback)
      .filter(Boolean)
      .join('；');

    const concreteSteps = [...guidance.concreteSteps];
    if (step.hint && !concreteSteps.some((s) => s.includes(step.hint!))) {
      concreteSteps.push(`题目专属提示：${step.hint}`);
    }

    return {
      stepIndex: step.index,
      passed: false,
      earnedScore: earned,
      maxScore,
      feedback: combinedFeedback || '本步尚未完成或参数有误。',
      concreteSteps,
      pitfallTip: guidance.pitfallTip,
      demoTopic: guidance.demoTopic,
      demoLabel: guidance.demoLabel,
    };
  });
}
