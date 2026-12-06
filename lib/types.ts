export type UserRole = 'super_admin' | 'teacher' | 'student';
export type SubjectId = 'it' | 'gt' | 'math2';

export type QuestionType =
  | 'word'
  | 'excel'
  | 'web'
  | 'file'
  | 'python'
  | 'database'
  | 'sketch3view'
  | 'circuit'
  | 'structure'
  | 'control'
  | 'craft'
  | 'space_vector'
  | 'conic_lab'
  | 'calculus_lab'
  | 'sequence_lab'
  | 'prob_stat_lab';

export type DifficultyLevel = '基础' | '中等' | '提高';
export type QuestionVisibility = 'private' | 'shared' | 'public';

export interface SubjectConfigItem {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  examContext: string;
  questionTypes: QuestionType[];
  isEnabled: boolean;
  isDefault: boolean;
  sortOrder: number;
}

export interface WordParagraph {
  id: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  lineHeight: number;
  indent: number;
  listType: 'none' | 'bullet' | 'number';
}

export interface WordTable {
  id: string;
  rows: string[][];
  headerBg?: string;
}

export interface WordImage {
  id: string;
  src: string;
  alt: string;
  width: number;
  align: 'left' | 'center' | 'right';
}

export interface WordState {
  paragraphs: WordParagraph[];
  tables: WordTable[];
  images: WordImage[];
  headerText: string;
  footerText: string;
  pageSetup: {
    orientation: 'portrait' | 'landscape';
    marginTop: number;
    marginBottom: number;
    marginLeft: number;
    marginRight: number;
  };
}

export interface ExcelCell {
  value: string;
  formula?: string;
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  bgColor?: string;
  align?: 'left' | 'center' | 'right';
  border?: boolean;
  numberFormat?: 'general' | 'number2' | 'percent' | 'currency';
}

export interface ExcelChart {
  id: string;
  type: 'column' | 'line' | 'pie';
  title: string;
  labelRange: string;
  dataRange: string;
}

export interface ExcelState {
  cells: Record<string, ExcelCell>;
  merges: string[];
  charts: ExcelChart[];
  sortInfo?: { column: string; order: 'asc' | 'desc' };
  filterInfo?: { column: string; keyword: string };
}

export interface WebFile {
  path: string;
  name: string;
  type: 'html' | 'css' | 'image';
  content: string;
}

export interface WebState {
  files: WebFile[];
}

export interface VirtualFileItem {
  id: string;
  path: string;
  name: string;
  type: 'folder' | 'file' | 'shortcut';
  parentPath: string;
  content?: string;
  targetPath?: string;
  readOnly?: boolean;
  hidden?: boolean;
  size?: number;
}

export interface FileState {
  items: VirtualFileItem[];
}

export interface PythonState {
  code: string;
  customInput?: string;
  lastOutput?: string;
  lastError?: string;
}

export interface DatabaseTable {
  name: string;
  columns: string[];
  rows: Array<Array<string | number | null>>;
}

export interface DatabaseState {
  tables: DatabaseTable[];
  sql: string;
  lastColumns?: string[];
  lastRows?: Array<Array<string | number | null>>;
  lastChanges?: number;
  lastError?: string;
}

// ==================== 高中通用技术 (gt) 仿真状态模型 ====================

export type SketchViewName = 'front' | 'top' | 'left';
export type SketchLineStyle = 'solid' | 'dashed' | 'center';

export interface SketchLine {
  view: SketchViewName;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style: SketchLineStyle;
}

export interface SketchDimension {
  id: string;
  view: SketchViewName;
  label: string;
  value: string;
}

export interface Sketch3ViewState {
  partTitle?: string;
  gridCols: number;
  gridRows: number;
  givenLines: SketchLine[];
  lines: SketchLine[];
  dimensions?: SketchDimension[];
}

export type CircuitComponentType =
  | 'vcc'
  | 'gnd'
  | 'switch'
  | 'resistor'
  | 'sensor_light'
  | 'sensor_temp'
  | 'transistor_npn'
  | 'relay'
  | 'led'
  | 'buzzer';

export interface CircuitComponent {
  id: string;
  type: CircuitComponentType;
  label: string;
  x: number;
  y: number;
  pins: string[];
  value?: string;
  closed?: boolean;
}

export interface CircuitWire {
  from: string;
  to: string;
}

export interface CircuitState {
  title?: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
  powered: boolean;
  lightLevel?: number;
  tempC?: number;
}

export interface StructureNode {
  id: string;
  x: number;
  y: number;
  label?: string;
  fixed?: boolean;
}

export interface StructureMember {
  from: string;
  to: string;
  material: 'wood' | 'steel' | 'aluminum';
}

export interface StructureState {
  taskTitle?: string;
  nodes: StructureNode[];
  baseMembers: StructureMember[];
  members: StructureMember[];
  jointType: 'rigid' | 'hinged';
  supportBaseWidth: number;
  testLoadN: number;
}

export interface ControlSystemState {
  systemTitle?: string;
  mode: 'open' | 'closed';
  availableOptions: string[];
  slots: {
    input: string;
    comparator?: string;
    controller: string;
    actuator: string;
    plant: string;
    sensor?: string;
    output: string;
  };
  hasFeedbackEdge: boolean;
  disturbance?: string;
}

export interface CraftProcessState {
  taskTitle?: string;
  availableSteps: string[];
  orderedSteps: string[];
  availableTools: string[];
  selectedTools: Record<string, string>;
  safetyOptions: string[];
  safetyChecks: string[];
  caliperMainMm?: number;
  caliperVernierDiv?: number;
  caliperReading?: string;
}

// ==================== 高二数学 (math2) 仿真状态模型 ====================

export interface SpaceVectorVertex {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface SpaceVectorEdge {
  from: string;
  to: string;
  dashed?: boolean;
}

export interface SpaceVectorState {
  solidTitle: string;
  solidKind?: 'cuboid' | 'prism3' | 'pyramid4';
  vertices: SpaceVectorVertex[];
  edges: SpaceVectorEdge[];
  originOptions: string[];
  selectedOrigin: string;
  axisMapping: { x: string; y: string; z: string };
  axisOptions: string[];
  targetPointLabels?: string[];
  pointCoords: Record<string, { x: string; y: string; z: string }>;
  targetVectorLabels?: string[];
  computedVectors: Record<string, { x: string; y: string; z: string }>;
  angleType?: 'line_plane' | 'dihedral' | 'line_line' | 'distance';
  angleLabel?: string;
  angleAnswer: string;
}

export interface ConicLabState {
  problemTitle: string;
  curveType: 'ellipse' | 'hyperbola' | 'parabola' | 'circle';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  markedPoints: Array<{ label: string; x: number; y: number }>;
  showDirectrix: boolean;
  directrixValue: string;
  showAsymptotes: boolean;
  asymptoteSlope: string;
  paramA: string;
  paramB: string;
  paramC: string;
  standardEquation: string;
  eccentricity: string;
  discriminantDelta: string;
  chordLength: string;
}

export interface CalculusSignRow {
  intervalLabel: string;
  fPrimeSign: '+' | '-' | '0' | '';
  monotonicity: '↗' | '↘' | '';
  extremumType: 'none' | '极大值' | '极小值' | '端点';
}

export interface CalculusLabState {
  problemTitle: string;
  expressionDisplay: string;
  curvePreset: {
    kind: 'poly' | 'xlnx' | 'exp_poly';
    coeffs: number[];
    xMin: number;
    xMax: number;
  };
  probeX: number;
  derivativeExpr: string;
  criticalPoints: string;
  signTable: CalculusSignRow[];
  tangentPointX: string;
  tangentEquation: string;
  localMax: string;
  localMin: string;
  closedInterval?: [number, number];
  intervalMax: string;
  intervalMin: string;
}

export interface SequenceLabState {
  problemTitle: string;
  givenRecurrence: string;
  firstTerms: [string, string, string, string];
  methodChoice:
    | '等差等比公式法'
    | '累加法'
    | '累乘法'
    | '构造等比数列法'
    | 'S_n与a_n关系法'
    | '';
  auxiliaryTransform: string;
  generalTermExpr: string;
  sumStrategy:
    | '公式直接求和'
    | '错位相减法'
    | '裂项相消法'
    | '分组求和法'
    | '倒序相加法'
    | '';
  sumExpr: string;
}

export interface ProbDistCol {
  xLabel: string;
  probExpr: string;
}

export interface ProbStatLabState {
  problemTitle: string;
  subMode: 'distribution' | 'regression_chi2';
  distTable: ProbDistCol[];
  expectationExpr: string;
  varianceExpr: string;
  scatterPoints: Array<{ x: number; y: number }>;
  xBar: string;
  yBar: string;
  regSlopeB: string;
  regInterceptA: string;
  regEquation: string;
  predictTargetX?: number;
  predictedY: string;
  contingency2x2?: [[number, number], [number, number]];
  chi2Value: string;
  independenceConclusion:
    | '有99%把握有关'
    | '有95%把握有关'
    | '无充分理由认为有关'
    | '';
}

export type SimulatorState =
  | WordState
  | ExcelState
  | WebState
  | FileState
  | PythonState
  | DatabaseState
  | Sketch3ViewState
  | CircuitState
  | StructureState
  | ControlSystemState
  | CraftProcessState
  | SpaceVectorState
  | ConicLabState
  | CalculusLabState
  | SequenceLabState
  | ProbStatLabState;

export interface QuestionStep {
  index: number;
  instruction: string;
  score: number;
  hint?: string;
}

export interface QuestionAsset {
  name: string;
  url: string;
  note?: string;
}

export interface ClientQuestion {
  id: string;
  subjectId?: SubjectId;
  title: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  knowledgePoints: string[];
  knowledgePointIds?: string[];
  scenario: string;
  totalScore: number;
  materials: {
    description: string;
    assets?: QuestionAsset[];
    initialState: SimulatorState;
  };
  steps: QuestionStep[];
  source: 'seed' | 'ai';
  visibility?: QuestionVisibility;
}

export interface FullQuestion extends ClientQuestion {
  checkpoints: Array<{
    id: string;
    stepIndex: number;
    description: string;
    score: number;
    ruleType: string;
    params: Record<string, unknown>;
  }>;
  referenceAnswer: SimulatorState;
  analysis: string[];
  commonMistakes: string[];
  status: 'draft' | 'published';
  ownerId: string;
  ownerName?: string;
  isOwner?: boolean;
  visibility: QuestionVisibility;
  createdAt: string;
  updatedAt: string;
}

export interface CheckpointResult {
  checkpointId: string;
  stepIndex: number;
  description: string;
  maxScore: number;
  earnedScore: number;
  passed: boolean;
  feedback: string;
  gradedByAi?: boolean;
}

export interface StepCheckResultItem {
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

export interface ExamQuestionResult {
  questionId: string;
  title: string;
  type: QuestionType;
  maxScore: number;
  autoScore: number;
  finalScore: number;
  checkpointResults: CheckpointResult[];
  gradedByAi?: boolean;
}

export interface SubmitResponse {
  submissionId: string;
  autoScore: number;
  hintPenalty: number;
  hintsUsedCount: number;
  finalScore: number;
  maxScore: number;
  checkpointResults: CheckpointResult[];
  gradedByAi: boolean;
  answerVisible?: boolean;
  referenceAnswer?: SimulatorState;
  analysis: string[];
  commonMistakes: string[];
}

export interface PortalUser {
  id: string;
  username: string;
  role: UserRole;
  realName: string;
  grade: string;
  className: string;
  studentNo?: string;
  teacherId?: string;
  teacherName?: string;
  classId?: string;
  subjectId?: SubjectId | '';
  mustChangePassword: boolean;
  unreadNotifications?: number;
}

export interface StudentExamCard {
  id: string;
  subjectId?: SubjectId;
  title: string;
  description: string;
  teacherName: string;
  questionCount: number;
  totalScore: number;
  duration: number;
  startTime: string;
  endTime: string;
  maxAttempts: number;
  attemptsUsed: number;
  scorePolicy: 'highest' | 'latest';
  showScoreImmediately: boolean;
  showAnswerPolicy: 'immediate' | 'after_end' | 'never';
  answerVisible: boolean;
  antiCheatSwitch: boolean;
  allowLate: boolean;
  allowPracticeRedo?: boolean;
  canPracticeRedo?: boolean;
  allowStepHints?: boolean;
  examStatus: string;
  canEnter: boolean;
  statusReason: string;
  hasInProgress: boolean;
  inProgressSubmissionId: string | null;
  remainingSeconds: number | null;
  displayScore: number | null;
  lastSubmittedAt: string | null;
  isPastDeadline: boolean;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  content: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface ClassItem {
  id: string;
  name: string;
  grade: string;
  inviteCode?: string;
  studentCount: number;
  isDefaultRegistration?: boolean;
  createdAt: string;
}

export interface KnowledgePointItem {
  id: string;
  subjectId?: SubjectId;
  type: QuestionType;
  chapter: string;
  name: string;
  isSystem: boolean;
}

export interface TeacherExamSummary {
  id: string;
  subjectId?: SubjectId;
  title: string;
  description: string;
  duration: number;
  startTime: string;
  endTime: string;
  status: 'draft' | 'published' | 'ended';
  runtimeStatus: string;
  questionCount: number;
  totalScore: number;
  targetSummary: string;
  assignedCount: number;
  submittedCount: number;
  avgScore: number | null;
  allowPracticeRedo?: boolean;
  allowStepHints?: boolean;
  createdAt: string;
}

export const TYPE_LABELS: Record<QuestionType, string> = {
  word: 'Word 文字处理',
  excel: 'Excel 电子表格',
  web: '网页制作 (HTML/CSS)',
  file: '文件与文件夹管理',
  python: 'Python 程序设计',
  database: '数据库与 SQL 查询',
  sketch3view: '三视图与技术草图',
  circuit: '电子控制电路调试',
  structure: '结构设计与受力测试',
  control: '控制系统框图设计',
  craft: '金工/木工工艺流程',
  space_vector: '空间向量与立体几何建系',
  conic_lab: '直线、圆与圆锥曲线探究',
  calculus_lab: '导数单调性与极值分析',
  sequence_lab: '数列递推与求和推演',
  prob_stat_lab: '概率分布与回归统计实验',
};
