import type { QuestionType, SubjectId } from './types';

export interface SubjectPackMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  examContext: string;
  questionTypes: QuestionType[];
}

export const SUBJECT_PACKS: Record<SubjectId, SubjectPackMeta> = {
  it: {
    id: 'it',
    name: '高中信息技术',
    shortName: '信息技术',
    description:
      '涵盖 Word 文字处理、Excel 电子表格、HTML/CSS 网页制作、文件管理、Python 程序设计与数据库 SQL 查询六大模块。',
    examContext: '普通高中学业水平考试（信息技术操作题）',
    questionTypes: ['word', 'excel', 'web', 'file', 'python', 'database'],
  },
  gt: {
    id: 'gt',
    name: '高中通用技术',
    shortName: '通用技术',
    description:
      '涵盖三视图与技术草图绘制、电子控制电路连线调试、结构设计与受力稳定实验、控制系统框图与金工/木工工艺流程五大实操模块。',
    examContext: '普通高中学业水平合格性考试（通用技术实践操作）',
    questionTypes: ['sketch3view', 'circuit', 'structure', 'control', 'craft'],
  },
  math2: {
    id: 'math2',
    name: '高二数学（安徽同步）',
    shortName: '高二数学',
    description:
      '对标安徽省普通高中高二数学（人教 A 版选择性必修第一至三册），涵盖空间向量建系、圆锥曲线探究、导数极值表、数列递推求和与概率统计实验五大交互模块。',
    examContext: '安徽省高二数学同步探究与阶段测试（操作题）',
    questionTypes: [
      'space_vector',
      'conic_lab',
      'calculus_lab',
      'sequence_lab',
      'prob_stat_lab',
    ],
  },
};

export const ALL_SUBJECT_IDS: SubjectId[] = ['it', 'gt', 'math2'];

export const ALL_QUESTION_TYPES: QuestionType[] = [
  'word',
  'excel',
  'web',
  'file',
  'python',
  'database',
  'sketch3view',
  'circuit',
  'structure',
  'control',
  'craft',
  'space_vector',
  'conic_lab',
  'calculus_lab',
  'sequence_lab',
  'prob_stat_lab',
];

export const SUBJECT_LABELS: Record<SubjectId, string> = {
  it: '高中信息技术',
  gt: '高中通用技术',
  math2: '高二数学',
};

export function getSubjectForType(type: QuestionType): SubjectId {
  if (SUBJECT_PACKS.gt.questionTypes.includes(type)) return 'gt';
  if (SUBJECT_PACKS.math2.questionTypes.includes(type)) return 'math2';
  return 'it';
}

export function getSubjectTypes(subjectId: SubjectId): QuestionType[] {
  return SUBJECT_PACKS[subjectId]?.questionTypes || SUBJECT_PACKS.it.questionTypes;
}

export function computeSiteTitle(
  enabledSubjects: Array<{ id: SubjectId; name: string; shortName: string }>,
  customTitle?: string
): string {
  const clean = (customTitle || '').trim();
  if (clean) return clean;
  if (enabledSubjects.length === 1) {
    return `${enabledSubjects[0].name}·操作题练习系统`;
  }
  return '高中多学科实操练习与测评系统';
}
