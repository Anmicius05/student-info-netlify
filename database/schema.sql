-- 学生信息管理系统 - Neon PostgreSQL 初始化脚本
-- 使用方式：在 Neon Console → SQL Editor 中粘贴执行（整段一次执行即可）

-- 用户表：管理员与学生账号共用，密码用 bcrypt 加密存储
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL       PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'STUDENT',
  real_name     VARCHAR(50),
  sno           VARCHAR(20)  UNIQUE,
  status        SMALLINT     NOT NULL DEFAULT 1,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE users IS '系统用户表（管理员/学生）';

-- 学生信息表：系统真正增删改查的管理对象
CREATE TABLE IF NOT EXISTS students (
  id         SERIAL       PRIMARY KEY,
  sno        VARCHAR(20)  NOT NULL UNIQUE,
  name       VARCHAR(50)  NOT NULL,
  gender     SMALLINT     DEFAULT 1,
  age        INT,
  class_name VARCHAR(50),
  major      VARCHAR(100),
  phone      VARCHAR(20),
  email      VARCHAR(100),
  user_id    INT          REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE students IS '学生信息表';
CREATE INDEX IF NOT EXISTS idx_students_name ON students(name);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_name);

-- 预置管理员：admin / admin（密码已用 bcrypt cost=10 加密）
INSERT INTO users(username, password_hash, role, real_name, status)
SELECT 'admin', '$2a$10$GWzo/XQ93owKCFhxn2sEsOsqgE7VNmVB2wRQkwIJ1liflvNu9n56.', 'ADMIN', '系统管理员', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');

-- 演示学生数据（无登录账号，仅用于管理员端查询演示）
INSERT INTO students(sno, name, gender, age, class_name, major, phone, email)
SELECT '20240001', '张伟', 1, 20, '软件工程1班', '软件工程', '13800138001', 'zhangwei@example.com'
WHERE NOT EXISTS (SELECT 1 FROM students WHERE sno = '20240001');
INSERT INTO students(sno, name, gender, age, class_name, major, phone, email)
SELECT '20240002', '李娜', 2, 19, '软件工程1班', '软件工程', '13800138002', 'lina@example.com'
WHERE NOT EXISTS (SELECT 1 FROM students WHERE sno = '20240002');
INSERT INTO students(sno, name, gender, age, class_name, major, phone, email)
SELECT '20240003', '王强', 1, 21, '计算机科学与技术2班', '计算机科学与技术', '13800138003', 'wangqiang@example.com'
WHERE NOT EXISTS (SELECT 1 FROM students WHERE sno = '20240003');

-- 演示学生账号：stu001 / 123456（密码已用 bcrypt cost=10 加密）
-- 关联到学号 20240001（张伟），登录后「我的信息」可看到该档案
INSERT INTO users(username, password_hash, role, real_name, sno, status)
SELECT 'stu001', '$2a$10$HtjnhQNvWbnk4I2UGdpRou/Qtr5XJLqCPVyJ8rW4ms7ljLvgMNUZG', 'STUDENT', '张伟', '20240001', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'stu001');

-- 把演示学生档案关联到该账号（students-mine 通过 user_id 找到本人信息）
UPDATE students SET user_id = (SELECT id FROM users WHERE username = 'stu001')
WHERE sno = '20240001' AND user_id IS NULL;
