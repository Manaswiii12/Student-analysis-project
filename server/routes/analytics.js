import express from 'express';
import { getDatabase } from '../database/init.js';

const router = express.Router();

// Get overall statistics
router.get('/overview', (req, res) => {
  const db = getDatabase();
  
  const queries = {
    totalStudents: 'SELECT COUNT(*) as count FROM students',
    totalSubjects: 'SELECT COUNT(*) as count FROM subjects',
    averageMarks: 'SELECT AVG(percentage) as average FROM marks',
    passRate: `
      SELECT 
        COUNT(CASE WHEN percentage >= 50 THEN 1 END) as passed,
        COUNT(*) as total,
        ROUND(COUNT(CASE WHEN percentage >= 50 THEN 1 END) * 100.0 / COUNT(*), 2) as pass_rate
      FROM marks
    `,
    attendanceRate: `
      SELECT 
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present,
        COUNT(*) as total,
        ROUND(COUNT(CASE WHEN status = 'present' THEN 1 END) * 100.0 / COUNT(*), 2) as attendance_rate
      FROM attendance
    `
  };
  
  const results = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;
  
  Object.entries(queries).forEach(([key, query]) => {
    db.get(query, [], (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      results[key] = row;
      completed++;
      
      if (completed === totalQueries) {
        res.json(results);
        db.close();
      }
    });
  });
});

// Get top performers
router.get('/top-performers', (req, res) => {
  const { limit = 10 } = req.query;
  const db = getDatabase();
  
  const query = `
    SELECT s.student_id, s.name, s.class, s.section,
           AVG(m.percentage) as average_percentage,
           COUNT(DISTINCT m.subject_id) as subjects_count
    FROM students s
    JOIN marks m ON s.student_id = m.student_id
    GROUP BY s.student_id
    HAVING subjects_count >= 3
    ORDER BY average_percentage DESC
    LIMIT ?
  `;
  
  db.all(query, [limit], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
    db.close();
  });
});

// Get subject-wise averages
router.get('/subject-averages', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT s.subject_code, s.subject_name,
           AVG(m.percentage) as average_percentage,
           COUNT(DISTINCT m.student_id) as students_count,
           MIN(m.percentage) as min_percentage,
           MAX(m.percentage) as max_percentage
    FROM subjects s
    JOIN marks m ON s.id = m.subject_id
    GROUP BY s.id
    ORDER BY average_percentage DESC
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

// Get attendance vs marks correlation
router.get('/attendance-correlation', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT s.student_id, s.name,
           AVG(m.percentage) as average_marks,
           COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / COUNT(a.id) as attendance_percentage
    FROM students s
    JOIN marks m ON s.student_id = m.student_id
    JOIN attendance a ON s.student_id = a.student_id
    GROUP BY s.student_id
    HAVING COUNT(a.id) > 0
    ORDER BY attendance_percentage DESC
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

// Get grade distribution
router.get('/grade-distribution', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT 
      CASE 
        WHEN percentage >= 90 THEN 'A+'
        WHEN percentage >= 80 THEN 'A'
        WHEN percentage >= 70 THEN 'B+'
        WHEN percentage >= 60 THEN 'B'
        WHEN percentage >= 50 THEN 'C'
        ELSE 'F'
      END as grade,
      COUNT(*) as count,
      ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM marks), 2) as percentage
    FROM marks
    GROUP BY grade
    ORDER BY 
      CASE 
        WHEN grade = 'A+' THEN 1
        WHEN grade = 'A' THEN 2
        WHEN grade = 'B+' THEN 3
        WHEN grade = 'B' THEN 4
        WHEN grade = 'C' THEN 5
        WHEN grade = 'F' THEN 6
      END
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

// Get class-wise performance
router.get('/class-performance', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT s.class, s.section,
           COUNT(DISTINCT s.student_id) as total_students,
           AVG(m.percentage) as class_average,
           COUNT(CASE WHEN m.percentage >= 50 THEN 1 END) * 100.0 / COUNT(m.id) as pass_rate
    FROM students s
    JOIN marks m ON s.student_id = m.student_id
    GROUP BY s.class, s.section
    ORDER BY s.class, s.section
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

// Get monthly trends
router.get('/monthly-trends', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT 
      strftime('%Y-%m', created_at) as month,
      AVG(percentage) as average_percentage,
      COUNT(*) as total_records
    FROM marks
    WHERE created_at >= date('now', '-12 months')
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month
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

// Get recent activity across marks and attendance
router.get('/recent-activity', (req, res) => {
  const { limit = 10 } = req.query;
  const db = getDatabase();

  const query = `
    SELECT * FROM (
      SELECT 
        'mark_added' AS type,
        m.id AS id,
        m.student_id,
        st.name AS student_name,
        sub.subject_name AS subject,
        ROUND(m.percentage, 2) AS score,
        NULL AS status,
        m.created_at AS created_at
      FROM marks m
      JOIN subjects sub ON m.subject_id = sub.id
      JOIN students st ON m.student_id = st.student_id

      UNION ALL

      SELECT 
        'attendance_updated' AS type,
        a.id AS id,
        a.student_id,
        st.name AS student_name,
        sub.subject_name AS subject,
        NULL AS score,
        a.status AS status,
        a.created_at AS created_at
      FROM attendance a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN students st ON a.student_id = st.student_id
    )
    ORDER BY datetime(created_at) DESC
    LIMIT ?
  `;

  db.all(query, [limit], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
    db.close();
  });
});
export default router;


