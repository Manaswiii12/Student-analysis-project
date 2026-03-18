import { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import ChartCard from '../components/ChartCard';
import { 
  Brain, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Target,
  Users,
  BookOpen,
  Activity
} from 'lucide-react';

const Predictions = () => {
  const { predictions, students, loading, api } = useData();
  const [selectedStudent, setSelectedStudent] = useState('');
  const [predictionResult, setPredictionResult] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [selectedView, setSelectedView] = useState('risk');

  useEffect(() => {
    if (predictions.riskAssessment.length === 0) {
      api.fetchPredictions();
    }
  }, []);

  // Default-select a student with sufficient data
  useEffect(() => {
    if (!selectedStudent && students && students.length > 0) {
      const candidate = students.find(s => Number(s.average_percentage) > 0 && Number(s.total_attendance_records || 0) >= 5);
      setSelectedStudent(candidate ? candidate.student_id : students[0].student_id);
    }
  }, [students, selectedStudent]);

  const handlePredictPerformance = async () => {
    if (!selectedStudent) return;

    setPredicting(true);
    try {
      const result = await api.predictPerformance(selectedStudent);
      setPredictionResult(result);
    } catch (error) {
      console.error('Prediction error:', error);
    } finally {
      setPredicting(false);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getDifficultyColor = (level) => {
    switch (level) {
      case 'very_difficult': return 'text-red-600 bg-red-100';
      case 'difficult': return 'text-orange-600 bg-orange-100';
      case 'moderate': return 'text-yellow-600 bg-yellow-100';
      case 'easy': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading.predictions) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const riskAssessment = predictions.riskAssessment || [];
  const subjectDifficulty = predictions.subjectDifficulty || [];

  // Prepare data for charts
  const riskChartData = [
    { name: 'Low Risk', value: riskAssessment.filter(s => s.risk_level === 'low').length },
    { name: 'Medium Risk', value: riskAssessment.filter(s => s.risk_level === 'medium').length },
    { name: 'High Risk', value: riskAssessment.filter(s => s.risk_level === 'high').length }
  ];

  const difficultyChartData = subjectDifficulty.map(subject => ({
    name: subject.subject_code,
    value: subject.difficulty_score
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Predictive Analytics</h1>
            <p className="text-gray-600 mt-2">AI-powered insights and performance predictions</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setSelectedView('risk')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedView === 'risk'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Risk Assessment
            </button>
            <button
              onClick={() => setSelectedView('difficulty')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedView === 'difficulty'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Subject Difficulty
            </button>
            <button
              onClick={() => setSelectedView('predictions')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedView === 'predictions'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Performance Predictions
            </button>
          </div>
        </div>
      </div>

      {selectedView === 'risk' && (
        <>
          {/* Risk Assessment Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Low Risk</p>
                  <p className="text-2xl font-bold text-green-600">
                    {riskAssessment.filter(s => s.risk_level === 'low').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Medium Risk</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {riskAssessment.filter(s => s.risk_level === 'medium').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">High Risk</p>
                  <p className="text-2xl font-bold text-red-600">
                    {riskAssessment.filter(s => s.risk_level === 'high').length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Risk Chart */}
          <ChartCard
            title="Student Risk Distribution"
            icon={Brain}
            type="pie"
            data={riskChartData}
            height={300}
          />

          {/* Risk Assessment Table */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Risk Assessment</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Performance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Attendance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Risk Level
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Recommendations
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {riskAssessment.map((student) => (
                    <tr key={student.student_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{student.name}</div>
                          <div className="text-sm text-gray-500">{student.class} - {student.section}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.average_percentage?.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.attendance_rate?.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskColor(student.risk_level)}`}>
                          {student.risk_level.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <ul className="list-disc list-inside">
                          {student.recommendations?.slice(0, 2).map((rec, index) => (
                            <li key={index}>{rec}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {selectedView === 'difficulty' && (
        <>
          {/* Subject Difficulty Chart */}
          <ChartCard
            title="Subject Difficulty Analysis"
            icon={BookOpen}
            type="bar"
            data={difficultyChartData}
            height={400}
          />

          {/* Subject Difficulty Table */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject Difficulty Analysis</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Subject
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Average %
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pass Rate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difficulty Level
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difficulty Score
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subjectDifficulty.map((subject) => (
                    <tr key={subject.subject_code} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{subject.subject_name}</div>
                          <div className="text-sm text-gray-500">{subject.subject_code}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {subject.average_percentage?.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {subject.pass_rate}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getDifficultyColor(subject.difficulty_level)}`}>
                          {subject.difficulty_level.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {subject.difficulty_score}/100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {selectedView === 'predictions' && (
        <>
          {/* Performance Prediction */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Individual Performance Prediction</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Student</label>
                <select
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className="input-field"
                >
                  <option value="">Choose a student...</option>
                  {students.map(student => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.name} ({student.student_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={handlePredictPerformance}
                  disabled={!selectedStudent || predicting}
                  className={`btn-primary w-full ${
                    !selectedStudent || predicting ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {predicting ? 'Predicting...' : 'Predict Performance'}
                </button>
              </div>
            </div>

            {/* Prediction Result */}
            {predictionResult && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="text-lg font-semibold text-blue-900 mb-3">Prediction Results</h4>
                {(
                  predictionResult.predicted_percentage === null ||
                  predictionResult.trend === 'insufficient_data'
                ) ? (
                  <div className="text-sm text-blue-800">
                    <p className="mb-2">Insufficient data for prediction. Upload more marks/attendance or select another student.</p>
                    {predictionResult.recommendations && (
                      <ul className="list-disc list-inside">
                        {predictionResult.recommendations.map((rec, index) => (
                          <li key={index}>{rec}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {Number.isFinite(Number(predictionResult.predicted_percentage)) ? Number(predictionResult.predicted_percentage).toFixed(1) : '—'}%
                      </div>
                      <div className="text-sm text-blue-700">Predicted Performance</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {Number.isFinite(Number(predictionResult.confidence)) ? Number(predictionResult.confidence).toFixed(1) : '—'}%
                      </div>
                      <div className="text-sm text-green-700">Confidence Level</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {predictionResult.trend}
                      </div>
                      <div className="text-sm text-purple-700">Performance Trend</div>
                    </div>
                  </div>
                )}
                
                {predictionResult.recommendations && predictionResult.predicted_percentage !== null && (
                  <div className="mt-4">
                    <h5 className="text-sm font-medium text-blue-900 mb-2">Recommendations:</h5>
                    <ul className="text-sm text-blue-800 space-y-1">
                      {predictionResult.recommendations.map((rec, index) => (
                        <li key={index}>• {rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Prediction Insights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Prediction Accuracy</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Historical Accuracy</span>
                  <span className="text-sm font-medium text-gray-900">87.3%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Model Confidence</span>
                  <span className="text-sm font-medium text-gray-900">High</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Data Points Used</span>
                  <span className="text-sm font-medium text-gray-900">12 months</span>
                </div>
              </div>
            </div>
            
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Model Performance</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Training Data</span>
                  <span className="text-sm font-medium text-gray-900">1,200+ records</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Algorithm</span>
                  <span className="text-sm font-medium text-gray-900">Linear Regression</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Last Updated</span>
                  <span className="text-sm font-medium text-gray-900">Today</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Predictions;
