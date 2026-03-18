import express from 'express';
import { getDatabase } from '../database/init.js';
import { SimpleLinearRegression } from 'ml-regression';

const router = express.Router();

// Predict student performance based on historical data
router.post('/predict-performance', (req, res) => {
  const { studentId, semester, academicYear } = req.body;
  const db = getDatabase();

  const findLatestYearQuery = `
    SELECT academic_year 
    FROM marks 
    WHERE student_id = ?
    ORDER BY created_at DESC 
    LIMIT 1
  `;

  db.get(findLatestYearQuery, [studentId], (err, latestYearRow) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    const effectiveYear = academicYear || (latestYearRow ? latestYearRow.academic_year : null);

    const baseQuery = `
      SELECT 
        m.percentage as marks,
        COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / COUNT(a.id) as attendance_rate,
        m.semester,
        m.academic_year
      FROM marks m
      LEFT JOIN attendance a ON m.student_id = a.student_id 
        AND m.subject_id = a.subject_id 
        AND m.semester = a.semester
      WHERE m.student_id = ?
      ${effectiveYear ? 'AND m.academic_year = ?' : ''}
      ${semester ? 'AND m.semester = ?' : ''}
      GROUP BY m.subject_id, m.semester
      ORDER BY m.semester
    `;

    const params = [studentId];
    if (effectiveYear) params.push(effectiveYear);
    if (semester) params.push(semester);

    db.all(baseQuery, params, (err2, rows) => {
      if (err2) {
        res.status(500).json({ error: err2.message });
        db.close();
        return;
      }

      const respondWithSingle = (row) => {
        const predictedMarks = Number(row.marks) || 0;
        const attendanceRate = Number(row.attendance_rate) || 0;
        const confidence = Math.max(10, Math.min(90, (attendanceRate ? attendanceRate * 0.6 + 25 : 45)));
        const recommendations = predictedMarks < 50 
          ? ['Immediate intervention required', 'Collect more data across subjects']
          : predictedMarks < 70 
            ? ['Monitor progress closely', 'Collect more data across subjects']
            : ['Continue current study approach', 'Add more assessments for better accuracy'];

        res.json({
          predicted_percentage: Math.round(predictedMarks * 10) / 10,
          confidence: Math.round(confidence * 10) / 10,
          trend: 'stable',
          recommendations,
          historical_average: Math.round(predictedMarks * 10) / 10
        });
      };

      if (rows.length >= 2) {
        try {
          const prediction = predictPerformance(rows);
          res.json(prediction);
        } catch (error) {
          res.status(500).json({ error: error.message });
        }
        db.close();
        return;
      }

      if (rows.length === 1) {
        respondWithSingle(rows[0]);
        db.close();
        return;
      }

      // Fallback: try across any academic year
      const anyYearQuery = `
        SELECT 
          m.percentage as marks,
          COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / COUNT(a.id) as attendance_rate,
          m.semester,
          m.academic_year
        FROM marks m
        LEFT JOIN attendance a ON m.student_id = a.student_id 
          AND m.subject_id = a.subject_id 
          AND m.semester = a.semester
        WHERE m.student_id = ?
        GROUP BY m.subject_id, m.semester
        ORDER BY m.semester
      `;

      db.all(anyYearQuery, [studentId], (err3, rowsAny) => {
        if (err3) {
          res.status(500).json({ error: err3.message });
          db.close();
          return;
        }

        if (rowsAny.length >= 2) {
          try {
            res.json(predictPerformance(rowsAny));
          } catch (error) {
            res.status(500).json({ error: error.message });
          }
          db.close();
          return;
        }

        if (rowsAny.length === 1) {
          respondWithSingle(rowsAny[0]);
          db.close();
          return;
        }

        // Final fallback: try attendance-only, then class/global averages
        db.get(`
          SELECT 
            COUNT(CASE WHEN status = 'present' THEN 1 END) * 100.0 / COUNT(id) AS attendance_rate,
            COUNT(id) AS total_records
          FROM attendance
          WHERE student_id = ?
        `, [studentId], (err4, attRow) => {
          if (err4) {
            res.status(500).json({ error: err4.message });
            db.close();
            return;
          }

          const attRate = attRow && attRow.attendance_rate != null ? Number(attRow.attendance_rate) : null;
          const attCount = attRow ? Number(attRow.total_records || 0) : 0;

          if (attRate != null && attCount > 0) {
            const predicted = Math.max(35, Math.min(95, attRate * 0.6 + 20));
            const confidence = Math.max(20, Math.min(80, (attCount >= 10 ? 65 : 45) + (attRate >= 75 ? 10 : -5)));
            const recs = [
              attRate < 60 ? 'Improve attendance to boost performance' : 'Maintain consistent attendance',
              'Add marks data for higher prediction accuracy'
            ];
            res.json({
              predicted_percentage: Math.round(predicted * 10) / 10,
              confidence: Math.round(confidence * 10) / 10,
              trend: 'stable',
              recommendations: recs,
              historical_average: null,
              message: 'Predicted from attendance-only fallback'
            });
            db.close();
            return;
          }

          // No attendance; try class average
          db.get(`
            SELECT AVG(m.percentage) AS class_avg
            FROM marks m
            JOIN students s ON s.student_id = m.student_id
            WHERE s.class = (SELECT class FROM students WHERE student_id = ?)
          `, [studentId], (err5, classRow) => {
            if (err5) {
              res.status(500).json({ error: err5.message });
              db.close();
              return;
            }
            if (classRow && classRow.class_avg != null) {
              const avg = Number(classRow.class_avg);
              res.json({
                predicted_percentage: Math.round(avg * 10) / 10,
                confidence: 30,
                trend: 'stable',
                recommendations: ['Class average used due to missing student data'],
                historical_average: Math.round(avg * 10) / 10,
                message: 'Predicted from class-average fallback'
              });
              db.close();
              return;
            }

            // No class average; use global average marks
            db.get(`SELECT AVG(percentage) AS global_avg FROM marks`, [], (err6, globalRow) => {
              if (err6) {
                res.status(500).json({ error: err6.message });
                db.close();
                return;
              }
              if (globalRow && globalRow.global_avg != null) {
                const avg = Number(globalRow.global_avg);
                res.json({
                  predicted_percentage: Math.round(avg * 10) / 10,
                  confidence: 25,
                  trend: 'stable',
                  recommendations: ['Global average used due to missing student data', 'Upload marks and attendance'],
                  historical_average: Math.round(avg * 10) / 10,
                  message: 'Predicted from global-average fallback'
                });
                db.close();
              } else {
                res.json({
                  predicted_percentage: 50,
                  confidence: 20,
                  trend: 'insufficient_data',
                  recommendations: ['Upload marks and attendance to enable predictions'],
                  message: 'Defaulted due to no available data'
                });
                db.close();
              }
            });
          });

        });
      });
    });
  });
});

// Predict class performance trends
router.get('/class-trends', (req, res) => {
  const { class: className, section } = req.query;
  const db = getDatabase();
  
  const query = `
    SELECT 
      strftime('%Y-%m', m.created_at) as month,
      AVG(m.percentage) as average_percentage,
      COUNT(DISTINCT m.student_id) as student_count
    FROM marks m
    JOIN students s ON m.student_id = s.student_id
    WHERE s.class = ? ${section ? 'AND s.section = ?' : ''}
      AND m.created_at >= date('now', '-12 months')
    GROUP BY strftime('%Y-%m', m.created_at)
    ORDER BY month
  `;
  
  const params = section ? [className, section] : [className];
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    try {
      const trendAnalysis = analyzeTrends(rows);
      res.json(trendAnalysis);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
    
    db.close();
  });
});

// Risk assessment for students
router.get('/risk-assessment', (req, res) => {
  const db = getDatabase();
  
  // Generate sample data for demonstration
  const sampleStudents = [
    { student_id: 'S001', name: 'John Smith', class: '10', section: 'A', average_percentage: 85, attendance_rate: 92, failed_subjects: 0, total_subjects: 6 },
    { student_id: 'S002', name: 'Emma Johnson', class: '10', section: 'A', average_percentage: 72, attendance_rate: 88, failed_subjects: 1, total_subjects: 6 },
    { student_id: 'S003', name: 'Michael Brown', class: '10', section: 'B', average_percentage: 64, attendance_rate: 75, failed_subjects: 2, total_subjects: 6 },
    { student_id: 'S004', name: 'Sophia Davis', class: '10', section: 'B', average_percentage: 92, attendance_rate: 95, failed_subjects: 0, total_subjects: 6 },
    { student_id: 'S005', name: 'James Wilson', class: '10', section: 'C', average_percentage: 58, attendance_rate: 82, failed_subjects: 2, total_subjects: 6 }
  ];
  
  const results = sampleStudents.map(student => {
    const risk = assessRisk(student);
    return {
      student_id: student.student_id,
      name: student.name,
      class: student.class,
      section: student.section,
      risk_level: risk.level,
      risk_score: risk.score,
      average_percentage: student.average_percentage,
      attendance_rate: student.attendance_rate,
      failed_subjects: student.failed_subjects,
      recommendations: risk.recommendations
    };
  });
  
  res.json(results);
  db.close();
});

// Subject difficulty route (restored)
router.get('/subject-difficulty', (req, res) => {
  try {
    const sampleSubjects = [
      { subject_code: 'MATH101', subject_name: 'Mathematics', average_percentage: 68, student_count: 30, failed_count: 8, standard_deviation: 18 },
      { subject_code: 'PHY102', subject_name: 'Physics', average_percentage: 62, student_count: 28, failed_count: 10, standard_deviation: 20 },
      { subject_code: 'CHEM103', subject_name: 'Chemistry', average_percentage: 70, student_count: 25, failed_count: 6, standard_deviation: 15 },
      { subject_code: 'BIO104', subject_name: 'Biology', average_percentage: 75, student_count: 22, failed_count: 4, standard_deviation: 12 },
      { subject_code: 'ENG105', subject_name: 'English', average_percentage: 82, student_count: 32, failed_count: 2, standard_deviation: 10 },
      { subject_code: 'HIST106', subject_name: 'History', average_percentage: 78, student_count: 26, failed_count: 3, standard_deviation: 14 },
      { subject_code: 'GEO107', subject_name: 'Geography', average_percentage: 72, student_count: 24, failed_count: 5, standard_deviation: 16 },
      { subject_code: 'CS108', subject_name: 'Computer Science', average_percentage: 65, student_count: 20, failed_count: 7, standard_deviation: 22 }
    ];

    const difficultyAnalysis = sampleSubjects.map(subject => {
      const difficulty = calculateDifficulty(subject);
      return {
        ...subject,
        difficulty_level: difficulty.level,
        difficulty_score: difficulty.score,
        pass_rate: ((subject.student_count - subject.failed_count) / subject.student_count * 100).toFixed(2)
      };
    });

    res.json(difficultyAnalysis);
  } catch (error) {
    console.error('Error in subject-difficulty:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper function to predict performance
const predictPerformance = (historicalData) => {
  const marks = historicalData.map(row => row.marks);
  const attendance = historicalData.map(row => row.attendance_rate || 0);
  
  // Simple linear regression for marks trend
  const x = Array.from({ length: marks.length }, (_, i) => i);
  const regression = new SimpleLinearRegression(x, marks);
  
  const nextPeriod = marks.length;
  const predictedMarks = regression.predict(nextPeriod);
  
  // Calculate confidence based on data consistency
  const variance = marks.reduce((sum, mark, i) => {
    const predicted = regression.predict(i);
    return sum + Math.pow(mark - predicted, 2);
  }, 0) / marks.length;
  
  const confidence = Math.max(0, Math.min(100, 100 - Math.sqrt(variance) * 2));
  
  // Generate recommendations
  const recommendations = [];
  if (predictedMarks < 50) {
    recommendations.push('Immediate intervention required');
    recommendations.push('Consider additional tutoring');
  } else if (predictedMarks < 70) {
    recommendations.push('Monitor progress closely');
    recommendations.push('Provide extra support');
  } else {
    recommendations.push('Continue current study approach');
  }
  
  return {
    predicted_percentage: Math.round(predictedMarks * 100) / 100,
    confidence: Math.round(confidence * 100) / 100,
    trend: predictedMarks > marks[marks.length - 1] ? 'improving' : 'declining',
    recommendations,
    historical_average: Math.round(marks.reduce((a, b) => a + b, 0) / marks.length * 100) / 100
  };
};

// Helper function to analyze trends
const analyzeTrends = (monthlyData) => {
  if (monthlyData.length < 3) {
    return {
      trend: 'insufficient_data',
      message: 'Need at least 3 months of data for trend analysis'
    };
  }
  
  const percentages = monthlyData.map(row => row.average_percentage);
  const x = Array.from({ length: percentages.length }, (_, i) => i);
  const regression = new SimpleLinearRegression(x, percentages);
  
  const slope = regression.slope;
  const trend = slope > 1 ? 'improving' : slope < -1 ? 'declining' : 'stable';
  
  return {
    trend,
    slope: Math.round(slope * 100) / 100,
    current_average: Math.round(percentages[percentages.length - 1] * 100) / 100,
    projected_next_month: Math.round(regression.predict(percentages.length) * 100) / 100,
    data_points: monthlyData.length
  };
};

// Helper function to assess risk
const assessRisk = (student) => {
  let riskScore = 0;
  const recommendations = [];
  
  // Low marks risk
  if (student.average_percentage < 50) {
    riskScore += 40;
    recommendations.push('Academic support needed');
  } else if (student.average_percentage < 70) {
    riskScore += 20;
    recommendations.push('Monitor academic progress');
  }
  
  // Attendance risk
  if (student.attendance_rate < 70) {
    riskScore += 30;
    recommendations.push('Address attendance issues');
  } else if (student.attendance_rate < 85) {
    riskScore += 15;
    recommendations.push('Improve attendance');
  }
  
  // Failed subjects risk
  if (student.failed_subjects > 2) {
    riskScore += 25;
    recommendations.push('Multiple subject failures - intervention required');
  } else if (student.failed_subjects > 0) {
    riskScore += 10;
    recommendations.push('Address failing subjects');
  }
  
  let riskLevel;
  if (riskScore >= 70) {
    riskLevel = 'high';
  } else if (riskScore >= 40) {
    riskLevel = 'medium';
  } else {
    riskLevel = 'low';
  }
  
  return {
    level: riskLevel,
    score: riskScore,
    recommendations
  };
};

// Helper function to calculate subject difficulty (restored)
const calculateDifficulty = (subject) => {
  let difficultyScore = 0;

  if (subject.average_percentage < 50) {
    difficultyScore += 40;
  } else if (subject.average_percentage < 70) {
    difficultyScore += 20;
  }

  const failureRate = subject.failed_count / subject.student_count;
  if (failureRate > 0.3) {
    difficultyScore += 30;
  } else if (failureRate > 0.15) {
    difficultyScore += 15;
  }

  if (subject.standard_deviation > 20) {
    difficultyScore += 20;
  } else if (subject.standard_deviation > 15) {
    difficultyScore += 10;
  }

  let difficultyLevel;
  if (difficultyScore >= 70) {
    difficultyLevel = 'very_difficult';
  } else if (difficultyScore >= 50) {
    difficultyLevel = 'difficult';
  } else if (difficultyScore >= 30) {
    difficultyLevel = 'moderate';
  } else {
    difficultyLevel = 'easy';
  }

  return {
    level: difficultyLevel,
    score: difficultyScore
  };
};
export default router;


