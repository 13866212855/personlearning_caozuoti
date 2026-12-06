import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { APP_CONFIG } from './config';
import { BUILTIN_KNOWLEDGE_POINTS } from './seed/knowledgePoints';
import { SEED_QUESTIONS } from './seed/questions';
import type { Question, QuestionType, QuestionVisibility, SubjectId } from './types';
import { SUBJECT_PACKS, computeSiteTitle, getSubjectForType, getSubjectTypes } from '../lib/subjects';

let dbInstance: Database.Database | null = null;

function hasColumn(
  db: Database.Database,
  table: string,
  column: string
): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  return cols.some((c) => c.name === column);
}

function tableExists(db: Database.Database, table: string): boolean {
  const row = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name = ?"
    )
    .get(table);
  return Boolean(row);
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(APP_CONFIG.dbPath), { recursive: true });
  fs.mkdirSync(APP_CONFIG.uploadsDir, { recursive: true });

  const db = new Database(APP_CONFIG.dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runSchemaAndMigrations(db);
  initializeDefaults(db);
  dbInstance = db;
  return db;
}

function runSchemaAndMigrations(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      real_name TEXT NOT NULL DEFAULT '',
      grade TEXT NOT NULL DEFAULT '',
      class_name TEXT NOT NULL DEFAULT '',
      student_no TEXT NOT NULL DEFAULT '',
      teacher_id TEXT DEFAULT '',
      class_id TEXT DEFAULT '',
      is_disabled INTEGER NOT NULL DEFAULT 0,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      grade TEXT NOT NULL DEFAULT '高一',
      teacher_id TEXT NOT NULL,
      invite_code TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_points (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      chapter TEXT NOT NULL,
      name TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 1,
      owner_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS llm_configs (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      base_url TEXT NOT NULL,
      api_key TEXT NOT NULL,
      text_model TEXT NOT NULL,
      image_model TEXT NOT NULL,
      temperature REAL NOT NULL DEFAULT 0.4,
      max_tokens INTEGER NOT NULL DEFAULT 4096,
      timeout_ms INTEGER NOT NULL DEFAULT 45000,
      teacher_daily_ai_limit INTEGER NOT NULL DEFAULT 30,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      knowledge_points_json TEXT NOT NULL,
      knowledge_point_ids_json TEXT NOT NULL DEFAULT '[]',
      scenario TEXT NOT NULL,
      total_score INTEGER NOT NULL DEFAULT 100,
      materials_json TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      checkpoints_json TEXT NOT NULL,
      reference_answer_json TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      common_mistakes_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      source TEXT NOT NULL DEFAULT 'seed',
      owner_id TEXT NOT NULL DEFAULT 'system',
      visibility TEXT NOT NULL DEFAULT 'public',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS drafts (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      exam_id TEXT NOT NULL DEFAULT '',
      state_json TEXT NOT NULL,
      hints_used_json TEXT NOT NULL DEFAULT '[]',
      elapsed_seconds INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(student_id, question_id, exam_id)
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      exam_id TEXT DEFAULT '',
      answer_json TEXT NOT NULL,
      auto_score REAL NOT NULL,
      final_score REAL NOT NULL,
      max_score REAL NOT NULL,
      checkpoint_results_json TEXT NOT NULL,
      hints_used_count INTEGER NOT NULL DEFAULT 0,
      hint_penalty REAL NOT NULL DEFAULT 0,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      teacher_comment TEXT DEFAULT '',
      adjusted_by TEXT DEFAULT '',
      graded_by_ai INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS generation_jobs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      type TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      count INTEGER NOT NULL,
      knowledge_point TEXT DEFAULT '',
      status TEXT NOT NULL,
      completed_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      errors_json TEXT NOT NULL DEFAULT '[]',
      created_question_ids_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      admin_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_generation_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      sender_id TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'system',
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '',
      exam_id TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      is_default INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
  `);

  // Non-destructive column additions on existing tables
  if (!hasColumn(db, 'llm_configs', 'teacher_daily_ai_limit')) {
    db.exec(
      'ALTER TABLE llm_configs ADD COLUMN teacher_daily_ai_limit INTEGER NOT NULL DEFAULT 30'
    );
  }

  if (!hasColumn(db, 'questions', 'owner_id')) {
    db.exec(
      "ALTER TABLE questions ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'system'"
    );
  }
  if (!hasColumn(db, 'questions', 'visibility')) {
    db.exec(
      "ALTER TABLE questions ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public'"
    );
  }
  if (!hasColumn(db, 'questions', 'knowledge_point_ids_json')) {
    db.exec(
      "ALTER TABLE questions ADD COLUMN knowledge_point_ids_json TEXT NOT NULL DEFAULT '[]'"
    );
  }

  // 平台对接：成员镜像与班级映射（只增列，不动现有数据）
  if (!hasColumn(db, 'users', 'platform_user_id')) {
    db.exec('ALTER TABLE users ADD COLUMN platform_user_id INTEGER');
  }
  if (!hasColumn(db, 'users', 'platform_username')) {
    db.exec("ALTER TABLE users ADD COLUMN platform_username TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'users', 'platform_role')) {
    db.exec("ALTER TABLE users ADD COLUMN platform_role TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'users', 'platform_class_id')) {
    db.exec('ALTER TABLE users ADD COLUMN platform_class_id INTEGER');
  }
  if (!hasColumn(db, 'users', 'platform_status')) {
    db.exec("ALTER TABLE users ADD COLUMN platform_status TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'users', 'platform_synced_at')) {
    db.exec("ALTER TABLE users ADD COLUMN platform_synced_at TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'users', 'last_login_at')) {
    db.exec("ALTER TABLE users ADD COLUMN last_login_at TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'classes', 'platform_class_id')) {
    db.exec('ALTER TABLE classes ADD COLUMN platform_class_id INTEGER');
  }
  if (!hasColumn(db, 'classes', 'platform_synced_at')) {
    db.exec("ALTER TABLE classes ADD COLUMN platform_synced_at TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'notifications', 'exam_id')) {
    db.exec("ALTER TABLE notifications ADD COLUMN exam_id TEXT NOT NULL DEFAULT ''");
  }

  // Non-destructive migration for old exams table -> legacy_exams
  if (tableExists(db, 'exams') && !hasColumn(db, 'exams', 'teacher_id')) {
    if (!tableExists(db, 'legacy_exams')) {
      db.exec('ALTER TABLE exams RENAME TO legacy_exams');
    } else {
      db.exec('DROP TABLE exams');
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS exams (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      teacher_id TEXT NOT NULL,
      duration INTEGER NOT NULL DEFAULT 40,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      max_attempts INTEGER NOT NULL DEFAULT 1,
      score_policy TEXT NOT NULL DEFAULT 'highest',
      show_score_immediately INTEGER NOT NULL DEFAULT 1,
      show_answer_policy TEXT NOT NULL DEFAULT 'after_end',
      shuffle INTEGER NOT NULL DEFAULT 0,
      anti_cheat_switch INTEGER NOT NULL DEFAULT 1,
      allow_late INTEGER NOT NULL DEFAULT 0,
      allow_practice_redo INTEGER NOT NULL DEFAULT 1,
      allow_step_hints INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exam_questions (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 1,
      score INTEGER NOT NULL DEFAULT 100
    );

    CREATE TABLE IF NOT EXISTS exam_assignments (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exam_submissions (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      attempt_no INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'in_progress',
      answers_json TEXT NOT NULL DEFAULT '{}',
      question_results_json TEXT NOT NULL DEFAULT '[]',
      auto_score REAL NOT NULL DEFAULT 0,
      final_score REAL NOT NULL DEFAULT 0,
      max_score REAL NOT NULL DEFAULT 0,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      switch_count INTEGER NOT NULL DEFAULT 0,
      is_late INTEGER NOT NULL DEFAULT 0,
      teacher_comment TEXT NOT NULL DEFAULT '',
      adjusted_by TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL,
      submitted_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role_teacher_class ON users(role, teacher_id, class_id);
    CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);
    CREATE INDEX IF NOT EXISTS idx_exam_assignments_exam ON exam_assignments(exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_assignments_target ON exam_assignments(target_type, target_id);
    CREATE INDEX IF NOT EXISTS idx_exam_questions_exam ON exam_questions(exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_submissions_exam_stu ON exam_submissions(exam_id, student_id, status);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at);
    CREATE INDEX IF NOT EXISTS idx_submissions_student_q ON submissions(student_id, question_id);

    CREATE TABLE IF NOT EXISTS class_teachers (
      class_id TEXT NOT NULL,
      teacher_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      PRIMARY KEY (class_id, teacher_id)
    );
    CREATE INDEX IF NOT EXISTS idx_class_teachers_teacher ON class_teachers(teacher_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_platform_user_id
      ON users(platform_user_id) WHERE platform_user_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_classes_platform_class_id
      ON classes(platform_class_id) WHERE platform_class_id IS NOT NULL;
  `);

  // 多学科扩展字段（只增列，不破坏现有数据）
  if (!hasColumn(db, 'knowledge_points', 'subject_id')) {
    db.exec("ALTER TABLE knowledge_points ADD COLUMN subject_id TEXT NOT NULL DEFAULT 'it'");
  }
  if (!hasColumn(db, 'questions', 'subject_id')) {
    db.exec("ALTER TABLE questions ADD COLUMN subject_id TEXT NOT NULL DEFAULT 'it'");
  }
  if (!hasColumn(db, 'exams', 'subject_id')) {
    db.exec("ALTER TABLE exams ADD COLUMN subject_id TEXT NOT NULL DEFAULT 'it'");
  }
  if (!hasColumn(db, 'users', 'subject_id')) {
    db.exec("ALTER TABLE users ADD COLUMN subject_id TEXT NOT NULL DEFAULT ''");
  }
  if (!hasColumn(db, 'exams', 'allow_practice_redo')) {
    db.exec(
      'ALTER TABLE exams ADD COLUMN allow_practice_redo INTEGER NOT NULL DEFAULT 1'
    );
  }
  if (!hasColumn(db, 'exams', 'allow_step_hints')) {
    db.exec(
      'ALTER TABLE exams ADD COLUMN allow_step_hints INTEGER NOT NULL DEFAULT 1'
    );
  }
  db.exec(`
    UPDATE questions
    SET subject_id = 'gt'
    WHERE type IN ('sketch3view', 'circuit', 'structure', 'control', 'craft')
      AND subject_id <> 'gt';
    UPDATE knowledge_points
    SET subject_id = 'gt'
    WHERE type IN ('sketch3view', 'circuit', 'structure', 'control', 'craft')
      AND subject_id <> 'gt';
    UPDATE questions
    SET subject_id = 'math2'
    WHERE type IN ('space_vector', 'conic_lab', 'calculus_lab', 'sequence_lab', 'prob_stat_lab')
      AND subject_id <> 'math2';
    UPDATE knowledge_points
    SET subject_id = 'math2'
    WHERE type IN ('space_vector', 'conic_lab', 'calculus_lab', 'sequence_lab', 'prob_stat_lab')
      AND subject_id <> 'math2';
  `);

  // Non-destructive migration from legacy students & admins tables into users
  const now = new Date().toISOString();
  if (tableExists(db, 'admins')) {
    const legacyAdmins = db.prepare('SELECT * FROM admins').all() as Array<{
      id: string;
      username: string;
      password_hash: string;
      is_default_password: number;
      created_at: string;
      updated_at: string;
    }>;
    const upsertAdmin = db.prepare(`
      INSERT OR IGNORE INTO users (
        id, username, password_hash, role, real_name, grade, class_name,
        student_no, teacher_id, class_id, is_disabled, must_change_password,
        created_at, updated_at
      ) VALUES (?, ?, ?, 'super_admin', '系统管理员', '', '', '', '', '', 0, ?, ?, ?)
    `);
    for (const a of legacyAdmins) {
      upsertAdmin.run(
        a.id,
        a.username,
        a.password_hash,
        a.is_default_password ? 1 : 0,
        a.created_at || now,
        a.updated_at || now
      );
    }
  }

  if (tableExists(db, 'students')) {
    const legacyStudents = db.prepare('SELECT * FROM students').all() as Array<{
      id: string;
      username: string;
      password_hash: string;
      real_name: string;
      grade: string;
      class_name: string;
      student_no: string;
      is_disabled: number;
      created_at: string;
    }>;
    const upsertStudent = db.prepare(`
      INSERT OR IGNORE INTO users (
        id, username, password_hash, role, real_name, grade, class_name,
        student_no, teacher_id, class_id, is_disabled, must_change_password,
        created_at, updated_at
      ) VALUES (?, ?, ?, 'student', ?, ?, ?, ?, '', '', ?, 0, ?, ?)
    `);
    for (const s of legacyStudents) {
      upsertStudent.run(
        s.id,
        s.username,
        s.password_hash,
        s.real_name || s.username,
        s.grade || '',
        s.class_name || '',
        s.student_no || '',
        s.is_disabled ? 1 : 0,
        s.created_at || now,
        s.created_at || now
      );
    }
  }
}

function initializeDefaults(db: Database.Database) {
  const now = new Date().toISOString();
  const envApiKey = APP_CONFIG.defaultLlm.apiKey.trim();
  const envApiKeyHash = envApiKey
    ? crypto.createHash('sha256').update(envApiKey).digest('hex')
    : '';

  // 1. Initialize default LLM configuration
  const llmExists = db
    .prepare('SELECT id, api_key FROM llm_configs WHERE id = 1')
    .get() as { id: number; api_key: string } | undefined;
  if (!llmExists) {
    db.prepare(
      `INSERT INTO llm_configs (id, base_url, api_key, text_model, image_model, temperature, max_tokens, timeout_ms, teacher_daily_ai_limit, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, 30, ?)`
    ).run(
      APP_CONFIG.defaultLlm.baseUrl,
      envApiKey,
      APP_CONFIG.defaultLlm.textModel,
      APP_CONFIG.defaultLlm.imageModel,
      APP_CONFIG.defaultLlm.temperature,
      APP_CONFIG.defaultLlm.maxTokens,
      APP_CONFIG.defaultLlm.timeoutMs,
      now
    );
    if (envApiKeyHash) {
      db.prepare(
        `INSERT INTO system_settings (key, value, updated_at)
         VALUES ('llm_env_api_key_hash', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      ).run(envApiKeyHash, now);
    }
  } else {
    db.prepare(
      `UPDATE llm_configs SET text_model = 'agnes-2.5-flash' WHERE id = 1 AND text_model = 'Agnes-2.5-flash'`
    ).run();
    db.prepare(
      `UPDATE llm_configs SET image_model = 'agnes-image-2.1-flash' WHERE id = 1 AND image_model = 'Agnes-Image-2.1-flash'`
    ).run();
    if (envApiKey) {
      const appliedRow = db
        .prepare("SELECT value FROM system_settings WHERE key = 'llm_env_api_key_hash'")
        .get() as { value: string } | undefined;
      if (!llmExists.api_key.trim() || appliedRow?.value !== envApiKeyHash) {
        db.prepare(
          'UPDATE llm_configs SET api_key = ?, updated_at = ? WHERE id = 1'
        ).run(envApiKey, now);
        db.prepare(
          `INSERT INTO system_settings (key, value, updated_at)
           VALUES ('llm_env_api_key_hash', ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        ).run(envApiKeyHash, now);
      }
    }
  }

  // 2. Ensure default super_admin, teacher, default class, and demo student exist
  const adminExists = db
    .prepare("SELECT id FROM users WHERE username = 'admin'")
    .get();
  if (!adminExists) {
    const hash = bcrypt.hashSync(['admin', '123'].join(''), 10);
    db.prepare(
      `INSERT INTO users (
        id, username, password_hash, role, real_name, grade, class_name,
        student_no, teacher_id, class_id, is_disabled, must_change_password,
        created_at, updated_at
      ) VALUES ('admin-1', 'admin', ?, 'super_admin', '超级管理员', '', '', '', '', '', 0, 1, ?, ?)`
    ).run(hash, now, now);
  }

  // 平台对接模式下教师、班级、学生都来自平台镜像：不创建演示数据，
  // 也不做“未归属学生挂到默认班”的兜底（平台上“没有班级”是合法状态）
  if (APP_CONFIG.platform.authMode !== 'platform') {
    seedDemoSchoolData(db, now);
  }

  // 2.5 Seed subjects (IT & GT enabled by default; math2 pre-installed disabled for admin toggle)
  const insertSubj = db.prepare(
    `INSERT OR IGNORE INTO subjects (id, name, short_name, description, is_enabled, is_default, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertSubj.run(
    'it',
    SUBJECT_PACKS.it.name,
    SUBJECT_PACKS.it.shortName,
    SUBJECT_PACKS.it.description,
    1,
    1,
    1,
    now
  );
  insertSubj.run(
    'gt',
    SUBJECT_PACKS.gt.name,
    SUBJECT_PACKS.gt.shortName,
    SUBJECT_PACKS.gt.description,
    1,
    0,
    2,
    now
  );
  insertSubj.run(
    'math2',
    SUBJECT_PACKS.math2.name,
    SUBJECT_PACKS.math2.shortName,
    SUBJECT_PACKS.math2.description,
    0,
    0,
    3,
    now
  );

  // 3. Seed/sync built-in system knowledge points (adds newly expanded points to existing DBs)
  const upsertKp = db.prepare(
    `INSERT INTO knowledge_points (id, subject_id, type, chapter, name, is_system, owner_id, created_at)
     VALUES (?, ?, ?, ?, ?, 1, '', ?)
     ON CONFLICT(id) DO UPDATE SET
       subject_id = excluded.subject_id,
       type = excluded.type,
       chapter = excluded.chapter,
       name = excluded.name
     WHERE knowledge_points.is_system = 1`
  );
  const txKp = db.transaction(() => {
    for (const kp of BUILTIN_KNOWLEDGE_POINTS) {
      upsertKp.run(kp.id, getSubjectForType(kp.type), kp.type, kp.chapter, kp.name, now);
    }
  });
  txKp();

  // 4. Seed/sync built-in questions (INSERT OR IGNORE adds newly added question types to existing DBs)
  const insertQ = db.prepare(`
    INSERT OR IGNORE INTO questions (
      id, subject_id, title, type, difficulty, knowledge_points_json, knowledge_point_ids_json, scenario,
      total_score, materials_json, steps_json, checkpoints_json,
      reference_answer_json, analysis_json, common_mistakes_json,
      status, source, owner_id, visibility, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system', 'public', ?, ?)
  `);

  const txQ = db.transaction((questions: Omit<Question, 'ownerId' | 'visibility'>[]) => {
    for (const q of questions) {
      insertQ.run(
        q.id,
        q.subjectId || getSubjectForType(q.type),
        q.title,
        q.type,
        q.difficulty,
        JSON.stringify(q.knowledgePoints),
        q.scenario,
        q.totalScore,
        JSON.stringify(q.materials),
        JSON.stringify(q.steps),
        JSON.stringify(q.checkpoints),
        JSON.stringify(q.referenceAnswer),
        JSON.stringify(q.analysis),
        JSON.stringify(q.commonMistakes),
        q.status,
        q.source,
        q.createdAt,
        q.updatedAt
      );
    }
  });
  txQ(SEED_QUESTIONS);

  // 5. Seed 1 published sample exam for default teacher & default class
  if (APP_CONFIG.platform.authMode !== 'platform') {
    seedSampleExam(db, now);
  }
}

// 演示教师、演示班级、演示学生、“未归属学生挂到默认班”的兜底与默认注册归属设置（仅本地账号模式）
function seedDemoSchoolData(db: Database.Database, now: string) {
  let teacherRow = db
    .prepare("SELECT id FROM users WHERE username = 'liujyteacher'")
    .get() as { id: string } | undefined;
  if (!teacherRow) {
    const teacherHash = bcrypt.hashSync(['123', '456'].join(''), 10);
    db.prepare(
      `INSERT INTO users (
        id, username, password_hash, role, real_name, grade, class_name,
        student_no, teacher_id, class_id, is_disabled, must_change_password,
        created_at, updated_at
      ) VALUES ('teacher-1', 'liujyteacher', ?, 'teacher', '刘老师', '', '', '', '', '', 0, 1, ?, ?)`
    ).run(teacherHash, now, now);
    teacherRow = { id: 'teacher-1' };
  }

  let defaultClass = db
    .prepare('SELECT id, name, grade FROM classes WHERE teacher_id = ? LIMIT 1')
    .get(teacherRow.id) as
    | { id: string; name: string; grade: string }
    | undefined;
  if (!defaultClass) {
    db.prepare(
      `INSERT INTO classes (id, name, grade, teacher_id, invite_code, created_at, updated_at)
       VALUES ('class-default-1', '高一(1)班', '高一', ?, 'IT2026', ?, ?)`
    ).run(teacherRow.id, now, now);
    defaultClass = { id: 'class-default-1', name: '高一(1)班', grade: '高一' };
  }

  const demoStudent = db
    .prepare("SELECT id FROM users WHERE username = 'a123'")
    .get() as { id: string } | undefined;
  if (!demoStudent) {
    const studentHash = bcrypt.hashSync(['123', '456'].join(''), 10);
    db.prepare(
      `INSERT INTO users (
        id, username, password_hash, role, real_name, grade, class_name,
        student_no, teacher_id, class_id, is_disabled, must_change_password,
        created_at, updated_at
      ) VALUES ('student-demo-1', 'a123', ?, 'student', '演示学生', ?, ?, '20260001', ?, ?, 0, 1, ?, ?)`
    ).run(
      studentHash,
      defaultClass.grade,
      defaultClass.name,
      teacherRow.id,
      defaultClass.id,
      now,
      now
    );
  }

  // Ensure any unattached legacy students are linked to default class if no teacher_id
  db.prepare(
    "UPDATE users SET teacher_id = ?, class_id = ? WHERE role = 'student' AND (teacher_id = '' OR teacher_id IS NULL)"
  ).run(teacherRow.id, defaultClass.id);

  // Seed default registration teacher/class setting if not yet configured
  const regTeacherSetting = db
    .prepare("SELECT value FROM system_settings WHERE key = 'default_registration_teacher_id'")
    .get();
  if (!regTeacherSetting) {
    db.prepare(
      "INSERT OR IGNORE INTO system_settings (key, value, updated_at) VALUES ('default_registration_teacher_id', ?, ?)"
    ).run(teacherRow.id, now);
    db.prepare(
      "INSERT OR IGNORE INTO system_settings (key, value, updated_at) VALUES ('default_registration_class_id', ?, ?)"
    ).run(defaultClass.id, now);
  }
}

// 给演示教师与演示班级发布一套示例考试（仅本地账号模式）
function seedSampleExam(db: Database.Database, now: string) {
  const teacherRow = db
    .prepare("SELECT id FROM users WHERE username = 'liujyteacher'")
    .get() as { id: string } | undefined;
  const defaultClass = teacherRow
    ? (db
        .prepare('SELECT id, name, grade FROM classes WHERE teacher_id = ? LIMIT 1')
        .get(teacherRow.id) as
        | { id: string; name: string; grade: string }
        | undefined)
    : undefined;
  if (!teacherRow || !defaultClass) return;

  const examCount = db
    .prepare('SELECT COUNT(*) as cnt FROM exams')
    .get() as { cnt: number };
  if (examCount.cnt === 0) {
    const startTime = new Date(Date.now() - 3600 * 1000).toISOString();
    const endTime = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    const sampleExamId = 'exam-seed-1';
    db.prepare(
      `INSERT INTO exams (
        id, title, description, teacher_id, duration, start_time, end_time,
        max_attempts, score_policy, show_score_immediately, show_answer_policy,
        shuffle, anti_cheat_switch, allow_late, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 40, ?, ?, 2, 'highest', 1, 'immediate', 0, 1, 0, 'published', ?, ?)`
    ).run(
      sampleExamId,
      '高一信息技术会考操作题综合摸底测试',
      '包含 Word 文字处理、Excel 电子表格、网页制作与文件管理各 1 题，请在规定时间内完成操作并交卷。',
      teacherRow.id,
      startTime,
      endTime,
      now,
      now
    );

    const sampleQIds = ['seed-word-1', 'seed-excel-1', 'seed-web-1', 'seed-file-1'];
    const insertEq = db.prepare(
      `INSERT INTO exam_questions (id, exam_id, question_id, sort_order, score)
       VALUES (?, ?, ?, ?, 100)`
    );
    sampleQIds.forEach((qid, idx) => {
      insertEq.run(`eq-seed-${idx + 1}`, sampleExamId, qid, idx + 1);
    });

    db.prepare(
      `INSERT INTO exam_assignments (id, exam_id, target_type, target_id)
       VALUES ('ea-seed-1', ?, 'class', ?)`
    ).run(sampleExamId, defaultClass.id);

    db.prepare(
      `INSERT INTO notifications (id, user_id, sender_id, type, title, content, link, is_read, created_at)
       VALUES ('notif-seed-1', 'student-demo-1', ?, 'exam_published', ?, ?, '/', 0, ?)`
    ).run(
      teacherRow.id,
      '新考试通知：高一信息技术会考操作题综合摸底测试',
      '刘老师发布了「高一信息技术会考操作题综合摸底测试」，包含 4 道操作题，请及时进入作答。',
      now
    );
  }

  // 自动补发一套 Python 程序设计与数据库 SQL 专项练习试卷（不重复覆盖）
  const pyDbExam = db
    .prepare("SELECT id FROM exams WHERE id = 'exam-seed-2'")
    .get();
  if (!pyDbExam) {
    const startTime = new Date(Date.now() - 3600 * 1000).toISOString();
    const endTime = new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString();
    const pyDbExamId = 'exam-seed-2';
    db.prepare(
      `INSERT OR IGNORE INTO exams (
        id, title, description, teacher_id, duration, start_time, end_time,
        max_attempts, score_policy, show_score_immediately, show_answer_policy,
        shuffle, anti_cheat_switch, allow_late, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 25, ?, ?, 3, 'highest', 1, 'immediate', 0, 1, 0, 'published', ?, ?)`
    ).run(
      pyDbExamId,
      '会考拓展专项：Python 程序设计与数据库 SQL 查询',
      '覆盖安徽省高中信息技术学业水平考试 Python 编程与数据库 SQL 查询实操题型，支持在线运行调试与逐步检查提示。',
      teacherRow.id,
      startTime,
      endTime,
      now,
      now
    );

    const pyDbQIds = ['seed-python-1', 'seed-database-1'];
    const insertEq2 = db.prepare(
      `INSERT OR IGNORE INTO exam_questions (id, exam_id, question_id, sort_order, score)
       VALUES (?, ?, ?, ?, 100)`
    );
    pyDbQIds.forEach((qid, idx) => {
      insertEq2.run(`eq-seed-pydb-${idx + 1}`, pyDbExamId, qid, idx + 1);
    });

    db.prepare(
      `INSERT OR IGNORE INTO exam_assignments (id, exam_id, target_type, target_id)
       VALUES ('ea-seed-2', ?, 'class', ?)`
    ).run(pyDbExamId, defaultClass.id);

    db.prepare(
      `INSERT OR IGNORE INTO notifications (id, user_id, sender_id, type, title, content, link, is_read, created_at)
       VALUES ('notif-seed-2', 'student-demo-1', ?, 'exam_published', ?, ?, '/', 0, ?)`
    ).run(
      teacherRow.id,
      '新专项练习：Python 程序设计与数据库 SQL 查询',
      '系统已新增 Python 编程与数据库 SQL 实战题库，欢迎进入练习并实时运行调试！',
      now
    );
  }
  // 自动补发一套「高中通用技术会考·实践操作综合模拟测试」（覆盖五大通用技术实操模块）
  const gtExam = db
    .prepare("SELECT id FROM exams WHERE id = 'exam-seed-gt-1'")
    .get();
  if (!gtExam) {
    const startTime = new Date(Date.now() - 3600 * 1000).toISOString();
    const endTime = new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString();
    const gtExamId = 'exam-seed-gt-1';
    db.prepare(
      `INSERT OR IGNORE INTO exams (
        id, subject_id, title, description, teacher_id, duration, start_time, end_time,
        max_attempts, score_policy, show_score_immediately, show_answer_policy,
        shuffle, anti_cheat_switch, allow_late, status, created_at, updated_at
      ) VALUES (?, 'gt', ?, ?, ?, 45, ?, ?, 3, 'highest', 1, 'immediate', 0, 0, 1, 'published', ?, ?)`
    ).run(
      gtExamId,
      '高中通用技术会考·实践操作综合模拟测试',
      '覆盖三视图补线与尺寸标注、电子控制电路连线调试、结构受力稳定实验、控制系统方框图与金工木工工艺流程五大通用技术实操题型。',
      teacherRow.id,
      startTime,
      endTime,
      now,
      now
    );

    const gtQIds = [
      'seed-gt-sketch-1',
      'seed-gt-circuit-1',
      'seed-gt-structure-1',
      'seed-gt-control-1',
      'seed-gt-craft-1',
    ];
    const insertEqGt = db.prepare(
      `INSERT OR IGNORE INTO exam_questions (id, exam_id, question_id, sort_order, score)
       VALUES (?, ?, ?, ?, 100)`
    );
    gtQIds.forEach((qid, idx) => {
      insertEqGt.run(`eq-seed-gt-${idx + 1}`, gtExamId, qid, idx + 1);
    });

    db.prepare(
      `INSERT OR IGNORE INTO exam_assignments (id, exam_id, target_type, target_id)
       VALUES ('ea-seed-gt-1', ?, 'class', ?)`
    ).run(gtExamId, defaultClass.id);

    db.prepare(
      `INSERT OR IGNORE INTO notifications (id, user_id, sender_id, type, title, content, link, is_read, created_at)
       VALUES ('notif-seed-gt-1', 'student-demo-1', ?, 'exam_published', ?, ?, '/', 0, ?)`
    ).run(
      teacherRow.id,
      '新增通用技术实践操作模拟卷',
      '系统已新增「高中通用技术会考·实践操作综合模拟测试」（5 道仿真交互操作题），欢迎体验！',
      now
    );
  }

  // 自动补发一套「安徽省高二数学同步·操作题专项练习卷」（默认在后台学科开启高二数学后对学生可见）
  const math2Exam = db
    .prepare("SELECT id FROM exams WHERE id = 'exam-seed-math2-1'")
    .get();
  if (!math2Exam) {
    const startTime = new Date(Date.now() - 3600 * 1000).toISOString();
    const endTime = new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString();
    const math2ExamId = 'exam-seed-math2-1';
    db.prepare(
      `INSERT OR IGNORE INTO exams (
        id, subject_id, title, description, teacher_id, duration, start_time, end_time,
        max_attempts, score_policy, show_score_immediately, show_answer_policy,
        shuffle, anti_cheat_switch, allow_late, status, created_at, updated_at
      ) VALUES (?, 'math2', ?, ?, ?, 60, ?, ?, 5, 'highest', 1, 'immediate', 0, 0, 1, 'published', ?, ?)`
    ).run(
      math2ExamId,
      '安徽省高二数学同步·五大核心操作题综合练测',
      '对标人教 A 版选择性必修一至三册，覆盖空间向量建系、椭圆弦长探究、导数单调极值表、递推数列求和与概率回归统计 5 类交互实操题。',
      teacherRow.id,
      startTime,
      endTime,
      now,
      now
    );

    const math2QIds = [
      'seed-math2-sv-1',
      'seed-math2-conic-1',
      'seed-math2-calc-1',
      'seed-math2-seq-1',
      'seed-math2-prob-1',
      'seed-math2-prob-2',
    ];
    const insertEqMath = db.prepare(
      `INSERT OR IGNORE INTO exam_questions (id, exam_id, question_id, sort_order, score)
       VALUES (?, ?, ?, ?, 100)`
    );
    math2QIds.forEach((qid, idx) => {
      insertEqMath.run(`eq-seed-math2-${idx + 1}`, math2ExamId, qid, idx + 1);
    });

    db.prepare(
      `INSERT OR IGNORE INTO exam_assignments (id, exam_id, target_type, target_id)
       VALUES ('ea-seed-math2-1', ?, 'class', ?)`
    ).run(math2ExamId, defaultClass.id);
  }
}

export interface SubjectConfigSummary {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  isEnabled: boolean;
  isDefault: boolean;
  sortOrder: number;
  questionTypes: QuestionType[];
}

export function getPublicSubjectsConfig(dbArg?: Database.Database): {
  subjects: SubjectConfigSummary[];
  enabledSubjects: SubjectConfigSummary[];
  defaultSubjectId: SubjectId;
  siteTitle: string;
  customSiteTitle: string;
} {
  const db = dbArg ?? getDb();
  const rows = db
    .prepare('SELECT * FROM subjects ORDER BY sort_order ASC, id ASC')
    .all() as Array<{
    id: string;
    name: string;
    short_name: string;
    description: string;
    is_enabled: number;
    is_default: number;
    sort_order: number;
  }>;

  const subjects: SubjectConfigSummary[] = rows.map((r) => {
    const sid = (
      r.id === 'gt' ? 'gt' : r.id === 'math2' ? 'math2' : 'it'
    ) as SubjectId;
    return {
      id: sid,
      name: r.name,
      shortName: r.short_name,
      description: r.description,
      isEnabled: Boolean(r.is_enabled),
      isDefault: Boolean(r.is_default),
      sortOrder: Number(r.sort_order || 0),
      questionTypes: getSubjectTypes(sid),
    };
  });

  const enabledSubjects = subjects.filter((s) => s.isEnabled);
  const defaultRow =
    enabledSubjects.find((s) => s.isDefault) ||
    enabledSubjects[0] ||
    subjects[0];
  const defaultSubjectId: SubjectId = defaultRow ? defaultRow.id : 'it';

  const customRow = db
    .prepare("SELECT value FROM system_settings WHERE key = 'site_title'")
    .get() as { value: string } | undefined;
  const customSiteTitle = (customRow?.value || '').trim();
  const siteTitle = computeSiteTitle(enabledSubjects, customSiteTitle);

  return {
    subjects,
    enabledSubjects,
    defaultSubjectId,
    siteTitle,
    customSiteTitle,
  };
}

export function rowToQuestion(row: Record<string, unknown>): Question {
  const type = row.type as Question['type'];
  return {
    id: String(row.id),
    subjectId: ((row.subject_id as SubjectId) || getSubjectForType(type)),
    title: String(row.title),
    type,
    difficulty: row.difficulty as Question['difficulty'],
    knowledgePoints: JSON.parse(String(row.knowledge_points_json || '[]')),
    knowledgePointIds: JSON.parse(String(row.knowledge_point_ids_json || '[]')),
    scenario: String(row.scenario),
    totalScore: Number(row.total_score),
    materials: JSON.parse(String(row.materials_json)),
    steps: JSON.parse(String(row.steps_json)),
    checkpoints: JSON.parse(String(row.checkpoints_json)),
    referenceAnswer: JSON.parse(String(row.reference_answer_json)),
    analysis: JSON.parse(String(row.analysis_json || '[]')),
    commonMistakes: JSON.parse(String(row.common_mistakes_json || '[]')),
    status: row.status as Question['status'],
    source: (row.source as 'seed' | 'ai') || 'seed',
    ownerId: String(row.owner_id || 'system'),
    visibility: (String(row.visibility || 'public') as QuestionVisibility),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function logAdminAction(
  adminId: string,
  adminUsername: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string
) {
  const db = getDb();
  db.prepare(
    `INSERT INTO admin_logs (id, admin_id, admin_username, action, target_type, target_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    adminId,
    adminUsername,
    action,
    targetType,
    targetId,
    details,
    new Date().toISOString()
  );
}

export interface DefaultRegistrationTarget {
  teacherId: string;
  teacherName: string;
  teacherUsername: string;
  classId: string;
  className: string;
  grade: string;
}

export function getDefaultRegistrationTarget(
  dbArg?: Database.Database
): DefaultRegistrationTarget | null {
  // 平台对接模式下没有"自助注册学生"，这套默认归属设置不再使用
  if (APP_CONFIG.platform.authMode === 'platform') return null;

  const db = dbArg ?? getDb();
  const teacherSetting = db
    .prepare(
      "SELECT value FROM system_settings WHERE key = 'default_registration_teacher_id'"
    )
    .get() as { value: string } | undefined;
  const classSetting = db
    .prepare(
      "SELECT value FROM system_settings WHERE key = 'default_registration_class_id'"
    )
    .get() as { value: string } | undefined;

  // If explicitly cleared to empty string, do not force assignment
  if (teacherSetting && teacherSetting.value === '') {
    return null;
  }

  let teacher:
    | { id: string; real_name: string; username: string }
    | undefined;

  if (teacherSetting?.value) {
    teacher = db
      .prepare(
        "SELECT id, real_name, username FROM users WHERE id = ? AND role = 'teacher' AND is_disabled = 0"
      )
      .get(teacherSetting.value) as
      | { id: string; real_name: string; username: string }
      | undefined;
  }

  if (!teacher) {
    teacher = db
      .prepare(
        "SELECT id, real_name, username FROM users WHERE role = 'teacher' AND is_disabled = 0 ORDER BY created_at ASC LIMIT 1"
      )
      .get() as
      | { id: string; real_name: string; username: string }
      | undefined;
  }

  if (!teacher) {
    return null;
  }

  let cls:
    | { id: string; name: string; grade: string }
    | undefined;

  if (classSetting?.value) {
    cls = db
      .prepare(
        'SELECT id, name, grade FROM classes WHERE id = ? AND teacher_id = ?'
      )
      .get(classSetting.value, teacher.id) as
      | { id: string; name: string; grade: string }
      | undefined;
  }

  if (!cls) {
    cls = db
      .prepare(
        'SELECT id, name, grade FROM classes WHERE teacher_id = ? ORDER BY created_at ASC LIMIT 1'
      )
      .get(teacher.id) as
      | { id: string; name: string; grade: string }
      | undefined;
  }

  return {
    teacherId: teacher.id,
    teacherName: teacher.real_name || teacher.username,
    teacherUsername: teacher.username,
    classId: cls?.id || '',
    className: cls?.name || '默认班级',
    grade: cls?.grade || '高一',
  };
}

export function setDefaultRegistrationTarget(
  dbArg: Database.Database | undefined,
  teacherId: string,
  classId?: string
): DefaultRegistrationTarget | null {
  const db = dbArg ?? getDb();
  const now = new Date().toISOString();

  if (!teacherId) {
    db.transaction(() => {
      db.prepare(
        "INSERT INTO system_settings (key, value, updated_at) VALUES ('default_registration_teacher_id', '', ?) ON CONFLICT(key) DO UPDATE SET value = '', updated_at = excluded.updated_at"
      ).run(now);
      db.prepare(
        "INSERT INTO system_settings (key, value, updated_at) VALUES ('default_registration_class_id', '', ?) ON CONFLICT(key) DO UPDATE SET value = '', updated_at = excluded.updated_at"
      ).run(now);
    })();
    return null;
  }

  const teacher = db
    .prepare(
      "SELECT id, real_name, username FROM users WHERE id = ? AND role = 'teacher' AND is_disabled = 0"
    )
    .get(teacherId) as
    | { id: string; real_name: string; username: string }
    | undefined;
  if (!teacher) {
    throw new Error('指定的教师账号不存在或已被禁用');
  }

  let cls:
    | { id: string; name: string; grade: string }
    | undefined;

  if (classId) {
    cls = db
      .prepare(
        'SELECT id, name, grade FROM classes WHERE id = ? AND teacher_id = ?'
      )
      .get(classId, teacher.id) as
      | { id: string; name: string; grade: string }
      | undefined;
    if (!cls) {
      throw new Error('指定的班级不存在或不属于该教师');
    }
  } else {
    cls = db
      .prepare(
        'SELECT id, name, grade FROM classes WHERE teacher_id = ? ORDER BY created_at ASC LIMIT 1'
      )
      .get(teacher.id) as
      | { id: string; name: string; grade: string }
      | undefined;
  }

  // Ensure teacher has at least one class so newly registered students receive class exams seamlessly
  if (!cls) {
    const newClassId = `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let inviteCode = generateInviteCode();
    while (
      db.prepare('SELECT id FROM classes WHERE invite_code = ?').get(inviteCode)
    ) {
      inviteCode = generateInviteCode();
    }
    db.prepare(
      `INSERT INTO classes (id, name, grade, teacher_id, invite_code, created_at, updated_at)
       VALUES (?, '高一(1)班', '高一', ?, ?, ?, ?)`
    ).run(newClassId, teacher.id, inviteCode, now, now);
    cls = { id: newClassId, name: '高一(1)班', grade: '高一' };
  }

  db.transaction(() => {
    db.prepare(
      "INSERT INTO system_settings (key, value, updated_at) VALUES ('default_registration_teacher_id', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).run(teacher.id, now);
    db.prepare(
      "INSERT INTO system_settings (key, value, updated_at) VALUES ('default_registration_class_id', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).run(cls!.id, now);
  })();

  return {
    teacherId: teacher.id,
    teacherName: teacher.real_name || teacher.username,
    teacherUsername: teacher.username,
    classId: cls.id,
    className: cls.name,
    grade: cls.grade,
  };
}
