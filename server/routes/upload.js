import express from 'express';
import multer from 'multer';
import csv from 'csv-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDatabase } from '../database/init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: path.join(__dirname, '../uploads/'),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

// Upload and process CSV files
router.post('/csv', upload.single('file'), (req, res) => {
  console.log('Upload request received:', req.body);
  console.log('File received:', req.file);
  
  if (!req.file) {
    console.log('No file uploaded');
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const filePath = req.file.path;
  const fileType = req.body.type; // 'students', 'marks', 'attendance'

  console.log('Processing file:', filePath, 'Type:', fileType);

  try {
    processCSVFile(filePath, fileType)
      .then(result => {
        console.log('File processed successfully:', result);
        // Clean up uploaded file
        fs.unlinkSync(filePath);
        res.json({
          message: 'File processed successfully',
          recordsProcessed: result.recordsProcessed,
          errors: result.errors
        });
      })
      .catch(error => {
        console.error('File processing error:', error);
        fs.unlinkSync(filePath);
        res.status(500).json({ error: error.message });
      });
  } catch (error) {
    console.error('Upload error:', error);
    fs.unlinkSync(filePath);
    res.status(500).json({ error: error.message });
  }
});

// Process CSV file based on type
const processCSVFile = (filePath, fileType) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    let recordsProcessed = 0;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        try {
          const processedData = processRowData(data, fileType);
          if (processedData && processedData.student_id) {
            results.push(processedData);
          }
          recordsProcessed++;
        } catch (error) {
          errors.push({ row: recordsProcessed + 1, error: error.message, data });
          recordsProcessed++;
        }
      })
      .on('end', () => {
        insertDataToDatabase(results, fileType)
          .then(() => {
            resolve({ recordsProcessed, errors });
          })
          .catch(reject);
      })
      .on('error', reject);
  });
};

// Process individual row data based on file type
const processRowData = (data, fileType) => {
  // Clean and normalize keys: trim, lowercase, replace spaces/hyphens with underscores
  const cleanData = {};
  Object.keys(data).forEach(key => {
    const value = data[key];
    if (value !== null && value !== undefined && value !== '') {
      const normalizedKey = key.trim().toLowerCase().replace(/[\s\-]+/g, '_');
      cleanData[normalizedKey] = value;
    }
  });

  // Helper to fetch first available alias value
  const getVal = (...aliases) => {
    for (const a of aliases) {
      if (cleanData[a] !== undefined) return cleanData[a];
    }
    return undefined;
  };

  switch (fileType) {
    case 'students': {
      const studentId = getVal('student_id', 'studentid', 'sid', 'roll_no', 'reg_no', 'rollno', 'regno');
      if (!studentId) {
        throw new Error('Student ID is required');
      }
      return {
        student_id: studentId,
        name: getVal('name') || 'Unknown',
        email: getVal('email') || null,
        class: getVal('class', 'grade') || 'Unknown',
        section: getVal('section') || null,
        date_of_birth: getVal('date_of_birth', 'dob') || null
      };
    }

    case 'marks': {
      const marksStudentId = getVal('student_id', 'studentid', 'sid', 'roll_no', 'reg_no');
      const subjectCode = getVal('subject_code', 'subjectcode', 'subject', 'course_code', 'sub_code', 'subcode');
      if (!marksStudentId || !subjectCode) {
        throw new Error('Student ID and Subject Code are required');
      }
      return {
        student_id: marksStudentId,
        subject_code: subjectCode,
        exam_type: getVal('exam_type', 'examtype', 'assessment', 'test') || 'final',
        marks_obtained: parseFloat(getVal('marks_obtained', 'marksobtained', 'marks', 'score') || 0),
        total_marks: parseFloat(getVal('total_marks', 'totalmarks', 'max_marks') || 100),
        semester: getVal('semester', 'term') || 'Fall 2023',
        academic_year: getVal('academic_year', 'academicyear', 'year', 'session') || '2023-24'
      };
    }

    case 'attendance': {
      const attendanceStudentId = getVal('student_id', 'studentid', 'sid', 'roll_no', 'reg_no');
      const attendanceSubjectCode = getVal('subject_code', 'subjectcode', 'subject', 'course_code', 'sub_code', 'subcode');
      if (!attendanceStudentId || !attendanceSubjectCode) {
        throw new Error('Student ID and Subject Code are required');
      }
      
      const rawStatus = String(getVal('status', 'attendance', 'attendance_status') || 'present').trim().toLowerCase();
      const statusMap = {
        'present': 'present', 'p': 'present', '1': 'present', 'yes': 'present', 'y': 'present',
        'absent': 'absent', 'a': 'absent', '0': 'absent', 'no': 'absent', 'n': 'absent',
        'late': 'late', 'l': 'late', 'tardy': 'late'
      };
      const normalizedStatus = statusMap[rawStatus] || 'present';
      return {
        student_id: attendanceStudentId,
        subject_code: attendanceSubjectCode,
        date: getVal('date', 'attendance_date', 'record_date') || new Date().toISOString().split('T')[0],
        status: normalizedStatus,
        semester: getVal('semester', 'term') || 'Fall 2023',
        academic_year: getVal('academic_year', 'academicyear', 'year', 'session') || '2023-24'
      };
    }

    default:
      throw new Error('Invalid file type');
  }
};

// Insert processed data to database
const insertDataToDatabase = (data, fileType) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();

    if (data.length === 0) {
      db.close();
      resolve();
      return;
    }

    let query, values;

    switch (fileType) {
      case 'students':
        query = `
          INSERT OR REPLACE INTO students (student_id, name, email, class, section, date_of_birth)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        values = data.map(row => [
          row.student_id, row.name, row.email, row.class, row.section, row.date_of_birth
        ]);
        break;

      case 'marks':
        query = `
          INSERT INTO marks (student_id, subject_id, exam_type, marks_obtained, total_marks, semester, academic_year)
          VALUES (?, (SELECT id FROM subjects WHERE subject_code = ?), ?, ?, ?, ?, ?)
        `;
        values = data.map(row => [
          row.student_id, row.subject_code, row.exam_type, row.marks_obtained, 
          row.total_marks, row.semester, row.academic_year
        ]);
        break;

      case 'attendance':
        query = `
          INSERT INTO attendance (student_id, subject_id, date, status, semester, academic_year)
          VALUES (?, (SELECT id FROM subjects WHERE subject_code = ?), ?, ?, ?, ?)
        `;
        values = data.map(row => [
          row.student_id, row.subject_code, row.date, row.status, row.semester, row.academic_year
        ]);
        break;

      default:
        reject(new Error('Invalid file type'));
        return;
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      // Ensure subjects exist for marks/attendance datasets
      if (fileType === 'marks' || fileType === 'attendance') {
        const uniqueSubjectCodes = Array.from(new Set(data.map(r => r.subject_code).filter(Boolean)));
        if (uniqueSubjectCodes.length > 0) {
          const subjStmt = db.prepare(`INSERT OR IGNORE INTO subjects (subject_code, subject_name, credits) VALUES (?, ?, 1)`);
          uniqueSubjectCodes.forEach(code => {
            subjStmt.run([code, code], (err) => {
              if (err) {
                console.error('Error upserting subject:', code, err);
              }
            });
          });
          subjStmt.finalize();
        }
      }
      
      const stmt = db.prepare(query);
      
      values.forEach(valueSet => {
        stmt.run(valueSet, (err) => {
          if (err) {
            console.error('Error inserting row:', err);
          }
        });
      });
      
      stmt.finalize((err) => {
        if (err) {
          db.run('ROLLBACK');
          reject(err);
          return;
        }
        
        db.run('COMMIT', (err) => {
          if (err) {
            reject(err);
            return;
          }
          db.close();
          resolve();
        });
      });
    });
  });
};

// Get upload history
router.get('/history', (req, res) => {
  const db = getDatabase();
  
  const query = `
    SELECT 
      'students' as type,
      COUNT(*) as count,
      MAX(created_at) as last_updated
    FROM students
    UNION ALL
    SELECT 
      'marks' as type,
      COUNT(*) as count,
      MAX(created_at) as last_updated
    FROM marks
    UNION ALL
    SELECT 
      'attendance' as type,
      COUNT(*) as count,
      MAX(created_at) as last_updated
    FROM attendance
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

// Generate sample CSV templates
router.get('/template/:type', (req, res) => {
  const { type } = req.params;
  
  let headers, sampleData;
  
  switch (type) {
    case 'students':
      headers = ['student_id', 'name', 'email', 'class', 'section', 'date_of_birth'];
      sampleData = [
        ['STU001', 'John Doe', 'john.doe@email.com', 'Grade 10', 'A', '2005-01-15'],
        ['STU002', 'Jane Smith', 'jane.smith@email.com', 'Grade 10', 'A', '2005-03-22']
      ];
      break;
      
    case 'marks':
      headers = ['student_id', 'subject_code', 'exam_type', 'marks_obtained', 'total_marks', 'semester', 'academic_year'];
      sampleData = [
        ['STU001', 'MATH101', 'final', '85', '100', 'Fall 2023', '2023-24'],
        ['STU001', 'PHY101', 'final', '78', '100', 'Fall 2023', '2023-24']
      ];
      break;
      
    case 'attendance':
      headers = ['student_id', 'subject_code', 'date', 'status', 'semester', 'academic_year'];
      sampleData = [
        ['STU001', 'MATH101', '2023-09-01', 'present', 'Fall 2023', '2023-24'],
        ['STU001', 'MATH101', '2023-09-02', 'absent', 'Fall 2023', '2023-24']
      ];
      break;
      
    default:
      return res.status(400).json({ error: 'Invalid template type' });
  }
  
  const csvContent = [headers, ...sampleData]
    .map(row => row.map(field => `"${field}"`).join(','))
    .join('\n');
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${type}_template.csv"`);
  res.send(csvContent);
});

export default router;
