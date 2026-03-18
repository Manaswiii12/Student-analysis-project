import { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import ChartCard from '../components/ChartCard';
import MetricCard from '../components/MetricCard';
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Users, 
  BookOpen,
  Target,
  Activity
} from 'lucide-react';

const Analytics = () => {
  const { analytics, loading, api } = useData();
  const [selectedView, setSelectedView] = useState('overview');

  useEffect(() => {
    if (!analytics.overview) {
      api.fetchAnalytics();
    }
  }, []);

  if (loading.analytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const overview = analytics.overview || {};
  const topPerformers = analytics.topPerformers || [];
  const subjectAverages = analytics.subjectAverages || [];
  const gradeDistribution = analytics.gradeDistribution || [];
  const classPerformance = analytics.classPerformance || [];
  const monthlyTrends = analytics.monthlyTrends || [];

  // Prepare data for charts
  const subjectChartData = subjectAverages.map(subject => ({
    name: subject.subject_code,
    value: subject.average_percentage
  }));

  const gradeChartData = gradeDistribution.map(grade => ({
    name: grade.grade,
    value: grade.count,
    percentage: grade.percentage
  }));

  const classChartData = classPerformance.map(cls => ({
    name: `${cls.class} ${cls.section}`,
    value: Number(cls.class_average),
    passRate: cls.pass_rate,
    students: cls.total_students
  }));

  const trendsChartData = monthlyTrends.map(trend => ({
    month: trend.month,
    average: trend.average_percentage,
    records: trend.total_records
  }));

  const attendanceCorrelation = analytics.attendanceCorrelation || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
            <p className="text-gray-600 mt-2">Comprehensive performance analytics and insights</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setSelectedView('overview')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedView === 'overview'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setSelectedView('detailed')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedView === 'detailed'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Detailed
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Students"
          value={overview.totalStudents?.count || 0}
          icon={Users}
          color="blue"
          trend="+5.2%"
          trendDirection="up"
        />
        <MetricCard
          title="Average Performance"
          value={`${overview.averageMarks?.average?.toFixed(1) || 0}%`}
          icon={BookOpen}
          color="green"
          trend="+2.1%"
          trendDirection="up"
        />
        <MetricCard
          title="Pass Rate"
          value={`${overview.passRate?.pass_rate || 0}%`}
          icon={Target}
          color="purple"
          trend="+1.8%"
          trendDirection="up"
        />
        <MetricCard
          title="Attendance Rate"
          value={`${overview.attendanceRate?.attendance_rate || 0}%`}
          icon={Activity}
          color="orange"
          trend="-0.5%"
          trendDirection="down"
        />
      </div>

      {selectedView === 'overview' ? (
        <>
          {/* Overview Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Grade Distribution"
              icon={PieChart}
              type="pie"
              data={gradeChartData}
              height={300}
            />
            <ChartCard
              title="Monthly Performance Trends"
              icon={TrendingUp}
              type="line"
              data={trendsChartData}
              height={300}
            />
          </div>

          {/* Subject Performance */}
          <ChartCard
            title="Subject-wise Average Performance"
            icon={BarChart3}
            type="bar"
            data={subjectChartData}
            height={400}
          />
        </>
      ) : (
        <>
          {/* Detailed Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Class Performance Comparison"
              icon={BarChart3}
              type="bar"
              data={classChartData}
              height={300}
            />
            <ChartCard
              title="Subject Difficulty Analysis"
              icon={PieChart}
              type="pie"
              data={subjectChartData}
              height={300}
            />
          </div>

          {/* Subject Details Table */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject Performance Details</h3>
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
                      Students
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Range
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Performance
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subjectAverages.map((subject) => {
                    const getPerformanceLevel = (avg) => {
                      if (avg >= 80) return { level: 'Excellent', color: 'text-green-600 bg-green-100' };
                      if (avg >= 70) return { level: 'Good', color: 'text-blue-600 bg-blue-100' };
                      if (avg >= 60) return { level: 'Average', color: 'text-yellow-600 bg-yellow-100' };
                      return { level: 'Needs Improvement', color: 'text-red-600 bg-red-100' };
                    };
                    
                    const performance = getPerformanceLevel(subject.average_percentage);
                    
                    return (
                      <tr key={subject.subject_code} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{subject.subject_name}</div>
                            <div className="text-sm text-gray-500">{subject.subject_code}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {subject.average_percentage.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {subject.students_count}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {subject.min_percentage.toFixed(1)}% - {subject.max_percentage.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${performance.color}`}>
                            {performance.level}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Class Performance Table */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Class Performance Summary</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Class
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Students
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Average %
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pass Rate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {classPerformance.map((cls, index) => {
                    const getClassStatus = (passRate) => {
                      if (passRate >= 90) return { status: 'Excellent', color: 'text-green-600 bg-green-100' };
                      if (passRate >= 80) return { status: 'Good', color: 'text-blue-600 bg-blue-100' };
                      if (passRate >= 70) return { status: 'Average', color: 'text-yellow-600 bg-yellow-100' };
                      return { status: 'Needs Attention', color: 'text-red-600 bg-red-100' };
                    };
                    
                    const status = getClassStatus(cls.pass_rate);
                    
                    return (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {cls.class} - {cls.section}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {cls.total_students}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {cls.class_average.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {cls.pass_rate.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                            {status.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;
