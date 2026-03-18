import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'database.sqlite');

export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
        reject(err);
        return;
      }
      console.log('📁 Connected to SQLite database');
    });

    // Create tables
    const createTables = `
      -- Students table
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT,
        class TEXT NOT NULL,
        section TEXT,
        date_of_birth DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Subjects table
      CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject_code TEXT UNIQUE NOT NULL,
        subject_name TEXT NOT NULL,
        credits INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Marks table
      CREATE TABLE IF NOT EXISTS marks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT NOT NULL,
        subject_id INTEGER NOT NULL,
        exam_type TEXT NOT NULL, -- 'midterm', 'final', 'assignment', 'quiz'
        marks_obtained REAL NOT NULL,
        total_marks REAL NOT NULL,
        percentage REAL GENERATED ALWAYS AS (marks_obtained / total_marks * 100),
        grade TEXT,
        semester TEXT,
        academic_year TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id),
        FOREIGN KEY (subject_id) REFERENCES subjects(id)
      );

      -- Attendance table
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT NOT NULL,
        subject_id INTEGER NOT NULL,
        date DATE NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late')),
        semester TEXT,
        academic_year TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id),
        FOREIGN KEY (subject_id) REFERENCES subjects(id)
      );

      -- Performance analytics table (precomputed for faster queries)
      CREATE TABLE IF NOT EXISTS performance_analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT NOT NULL,
        semester TEXT NOT NULL,
        academic_year TEXT NOT NULL,
        total_subjects INTEGER,
        total_marks REAL,
        average_percentage REAL,
        overall_grade TEXT,
        attendance_percentage REAL,
        rank_in_class INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id)
      );

      -- Create indexes for better performance
      CREATE INDEX IF NOT EXISTS idx_students_class ON students(class);
      CREATE INDEX IF NOT EXISTS idx_marks_student ON marks(student_id);
      CREATE INDEX IF NOT EXISTS idx_marks_subject ON marks(subject_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
      CREATE INDEX IF NOT EXISTS idx_performance_student ON performance_analytics(student_id);
    `;

    db.exec(createTables, (err) => {
      if (err) {
        console.error('Error creating tables:', err);
        reject(err);
        return;
      }
      console.log('📊 Database tables created successfully');
      
      // Insert sample data
      insertSampleData(db).then(() => {
        db.close();
        resolve();
      }).catch(reject);
    });
  });
};

const insertSampleData = (db) => {
  return new Promise((resolve, reject) => {
    const sampleData = `
      -- Insert sample subjects
      INSERT OR IGNORE INTO subjects (subject_code, subject_name, credits) VALUES
      ('MATH101', 'Mathematics', 4),
      ('PHY101', 'Physics', 3),
      ('CHEM101', 'Chemistry', 3),
      ('ENG101', 'English', 2),
      ('CS101', 'Computer Science', 4),
      ('BIO101', 'Biology', 3);

      -- Insert sample students
      INSERT OR IGNORE INTO students (student_id, name, email, class, section, date_of_birth) VALUES
      ('STU001', 'Alice Johnson', 'alice.johnson@email.com', 'Grade 10', 'A', '2005-03-15'),
      ('STU002', 'Bob Smith', 'bob.smith@email.com', 'Grade 10', 'A', '2005-07-22'),
      ('STU003', 'Carol Davis', 'carol.davis@email.com', 'Grade 10', 'B', '2005-01-10'),
      ('STU004', 'David Wilson', 'david.wilson@email.com', 'Grade 10', 'B', '2005-11-05'),
      ('STU005', 'Eva Brown', 'eva.brown@email.com', 'Grade 10', 'A', '2005-09-18'),
      ('STU006', 'Frank Miller', 'frank.miller@email.com', 'Grade 10', 'B', '2005-04-30'),
      ('STU007', 'Grace Lee', 'grace.lee@email.com', 'Grade 10', 'A', '2005-12-12'),
      ('STU008', 'Henry Taylor', 'henry.taylor@email.com', 'Grade 10', 'B', '2005-06-25'),
      ('STU009', 'Ivy Chen', 'ivy.chen@email.com', 'Grade 10', 'A', '2005-08-14'),
      ('STU010', 'Jack Anderson', 'jack.anderson@email.com', 'Grade 10', 'B', '2005-02-28');

      -- Insert sample marks
      INSERT OR IGNORE INTO marks (student_id, subject_id, exam_type, marks_obtained, total_marks, semester, academic_year) VALUES
      ('STU001', 1, 'final', 85, 100, 'Fall 2023', '2023-24'),
      ('STU001', 2, 'final', 78, 100, 'Fall 2023', '2023-24'),
      ('STU001', 3, 'final', 92, 100, 'Fall 2023', '2023-24'),
      ('STU002', 1, 'final', 76, 100, 'Fall 2023', '2023-24'),
      ('STU002', 2, 'final', 88, 100, 'Fall 2023', '2023-24'),
      ('STU002', 3, 'final', 81, 100, 'Fall 2023', '2023-24'),
      ('STU003', 1, 'final', 94, 100, 'Fall 2023', '2023-24'),
      ('STU003', 2, 'final', 89, 100, 'Fall 2023', '2023-24'),
      ('STU003', 3, 'final', 87, 100, 'Fall 2023', '2023-24'),
      ('STU004', 1, 'final', 72, 100, 'Fall 2023', '2023-24'),
      ('STU004', 2, 'final', 75, 100, 'Fall 2023', '2023-24'),
      ('STU004', 3, 'final', 68, 100, 'Fall 2023', '2023-24'),
      ('STU005', 1, 'final', 91, 100, 'Fall 2023', '2023-24'),
      ('STU005', 2, 'final', 86, 100, 'Fall 2023', '2023-24'),
      ('STU005', 3, 'final', 93, 100, 'Fall 2023', '2023-24');

      -- Insert sample attendance
      INSERT OR IGNORE INTO attendance (student_id, subject_id, date, status, semester, academic_year) VALUES
      ('STU001', 1, '2023-09-01', 'present', 'Fall 2023', '2023-24'),
      ('STU001', 1, '2023-09-02', 'present', 'Fall 2023', '2023-24'),
      ('STU001', 1, '2023-09-03', 'present', 'Fall 2023', '2023-24'),
      ('STU001', 2, '2023-09-01', 'present', 'Fall 2023', '2023-24'),
      ('STU001', 2, '2023-09-02', 'present', 'Fall 2023', '2023-24'),
      ('STU001', 2, '2023-09-03', 'absent', 'Fall 2023', '2023-24'),
      ('STU002', 1, '2023-09-01', 'present', 'Fall 2023', '2023-24'),
      ('STU002', 1, '2023-09-02', 'present', 'Fall 2023', '2023-24'),
      ('STU002', 1, '2023-09-03', 'present', 'Fall 2023', '2023-24'),
      ('STU002', 2, '2023-09-01', 'present', 'Fall 2023', '2023-24'),
      ('STU002', 2, '2023-09-02', 'present', 'Fall 2023', '2023-24'),
      ('STU002', 2, '2023-09-03', 'present', 'Fall 2023', '2023-24');
    `;

    db.exec(sampleData, (err) => {
      if (err) {
        console.error('Error inserting sample data:', err);
        reject(err);
        return;
      }
      console.log('📝 Sample data inserted successfully');
      resolve();
    });
  });
};

export const getDatabase = () => {
  return new sqlite3.Database(dbPath);
};
