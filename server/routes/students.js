import express from 'express';
import { getDatabase } from '../database/init.js';

const router = express.Router();

// Get all students
router.get('/', (req, res) => {
  const db = getDatabase();
  const query = `
    SELECT s.*, 
           COUNT(DISTINCT m.subject_id) as total_subjects,
           AVG(m.percentage) as average_percentage,
           COUNT(DISTINCT a.id) as total_attendance_records
    FROM students s
    LEFT JOIN marks m ON s.student_id = m.student_id
    LEFT JOIN attendance a ON s.student_id = a.student_id
    GROUP BY s.student_id
    ORDER BY s.name
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
    db.close();
  });
});

// Get student by ID
router.get('/:studentId', (req, res) => {
  const { studentId } = req.params;
  const db = getDatabase();
  
  const query = `
    SELECT s.*, 
           COUNT(DISTINCT m.subject_id) as total_subjects,
           AVG(m.percentage) as average_percentage,
           COUNT(DISTINCT a.id) as total_attendance_records
    FROM students s
    LEFT JOIN marks m ON s.student_id = m.student_id
    LEFT JOIN attendance a ON s.student_id = a.student_id
    WHERE s.student_id = ?
    GROUP BY s.student_id
  `;
  
  db.get(query, [studentId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    res.json(row);
    db.close();
  });
});

// Get student marks
router.get('/:studentId/marks', (req, res) => {
  const { studentId } = req.params;
  const db = getDatabase();
  
  const query = `
    SELECT m.*, s.subject_name, s.subject_code
    FROM marks m
    JOIN subjects s ON m.subject_id = s.id
    WHERE m.student_id = ?
    ORDER BY m.semester, s.subject_name
  `;
  
  db.all(query, [studentId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
    db.close();
  });
});

// Get student attendance
router.get('/:studentId/attendance', (req, res) => {
  const { studentId } = req.params;
  const db = getDatabase();
  
  const query = `
    SELECT a.*, s.subject_name, s.subject_code
    FROM attendance a
    JOIN subjects s ON a.subject_id = s.id
    WHERE a.student_id = ?
    ORDER BY a.date DESC
  `;
  
  db.all(query, [studentId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
    db.close();
  });
});

// Add new student
router.post('/', (req, res) => {
  const { student_id, name, email, class: studentClass, section, date_of_birth } = req.body;
  const db = getDatabase();
  
  const query = `
    INSERT INTO students (student_id, name, email, class, section, date_of_birth)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [student_id, name, email, studentClass, section, date_of_birth], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, student_id, message: 'Student added successfully' });
    db.close();
  });
});

// Update student
router.put('/:studentId', (req, res) => {
  const { studentId } = req.params;
  const { name, email, class: studentClass, section, date_of_birth } = req.body;
  const db = getDatabase();
  
  const query = `
    UPDATE students 
    SET name = ?, email = ?, class = ?, section = ?, date_of_birth = ?, updated_at = CURRENT_TIMESTAMP
    WHERE student_id = ?
  `;
  
  db.run(query, [name, email, studentClass, section, date_of_birth, studentId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    res.json({ message: 'Student updated successfully' });
    db.close();
  });
});

// Clear all students and related data (placed before param route to avoid shadowing)
router.delete('/all/clear', (req, res) => {
  const db = getDatabase();

  const steps = [
    { sql: 'DELETE FROM performance_analytics', key: 'performance_analytics' },
    { sql: 'DELETE FROM marks', key: 'marks' },
    { sql: 'DELETE FROM attendance', key: 'attendance' },
    { sql: 'DELETE FROM students', key: 'students' }
  ];

  const deleted = { performance_analytics: 0, marks: 0, attendance: 0, students: 0 };
  let idx = 0;

  const runNext = () => {
    if (idx >= steps.length) {
      res.json({ message: 'All student-related data cleared', deleted });
      db.close();
      return;
    }
    const { sql, key } = steps[idx++];
    db.run(sql, function(err) {
      if (err) {
        res.status(500).json({ error: err.message, step: key });
        db.close();
        return;
      }
      deleted[key] = this.changes || 0;
      runNext();
    });
  };

  runNext();
});

// Delete student
router.delete('/:studentId', (req, res) => {
  const { studentId } = req.params;
  const db = getDatabase();
  
  const query = 'DELETE FROM students WHERE student_id = ?';
  
  db.run(query, [studentId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    res.json({ message: 'Student deleted successfully' });
    db.close();
  });
});


export default router;


