import { useEffect } from 'react';
import { useData } from '../context/DataContext';
import MetricCard from '../components/MetricCard';
import ChartCard from '../components/ChartCard';
import TopPerformersTable from '../components/TopPerformersTable';
import RecentActivity from '../components/RecentActivity';
import { 
  Users, 
  BookOpen, 
  TrendingUp, 
  AlertTriangle,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react';

const Dashboard = () => {
  const { analytics, students, loading, api } = useData();

  useEffect(() => {
    if (!analytics.overview) {
      api.fetchAnalytics();
    }
  }, []);

  if (loading.analytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <span className="ml-3 text-gray-600">Loading analytics...</span>
      </div>
    );
  }

  const overview = analytics.overview || {};
  const topPerformers = analytics.topPerformers || [];
  const gradeDistribution = analytics.gradeDistribution || [];
  const monthlyTrends = analytics.monthlyTrends || [];

  // Prepare grade distribution data for pie chart
  const gradeChartData = gradeDistribution.map(grade => ({
    name: grade.grade,
    value: grade.count,
    percentage: grade.percentage
  }));

  // Prepare monthly trends data for line chart
  const trendsChartData = monthlyTrends.map(trend => ({
    month: trend.month,
    average: trend.average_percentage,
    records: trend.total_records
  }));

  // Student-based quick stats counts (exclude students without marks from fail)
  const studentsWithMarks = students.filter(s => s.average_percentage !== null && s.average_percentage !== undefined);
  const studentsPassedCount = studentsWithMarks.filter(s => s.average_percentage >= 50).length;
  const studentsFailedCount = studentsWithMarks.filter(s => s.average_percentage < 50).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Student Performance Dashboard</h1>
            <p className="text-gray-600 mt-2">Comprehensive analytics and insights for academic performance</p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Activity className="h-4 w-4" />
            <span>Last updated: {new Date().toLocaleTimeString()}</span>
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
          title="Average Marks"
          value={`${overview.averageMarks?.average?.toFixed(1) || 0}%`}
          icon={BookOpen}
          color="green"
          trend="+2.1%"
          trendDirection="up"
        />
        <MetricCard
          title="Pass Rate"
          value={`${overview.passRate?.pass_rate || 0}%`}
          icon={TrendingUp}
          color="purple"
          trend="+1.8%"
          trendDirection="up"
        />
        <MetricCard
          title="Attendance Rate"
          value={`${overview.attendanceRate?.attendance_rate || 0}%`}
          icon={AlertTriangle}
          color="orange"
          trend="-0.5%"
          trendDirection="down"
        />
      </div>

      {/* Charts Row */}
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
          icon={BarChart3}
          type="line"
          data={trendsChartData}
          height={300}
        />
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopPerformersTable 
          data={topPerformers.slice(0, 5)} 
          title="Top Performers"
        />
        <RecentActivity />
      </div>

      {/* Quick Stats */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary-600">
              {overview.totalSubjects?.count || 0}
            </div>
            <div className="text-sm text-gray-600">Subjects</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {studentsPassedCount}
            </div>
            <div className="text-sm text-gray-600">Students Passed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {studentsFailedCount}
            </div>
            <div className="text-sm text-gray-600">Students Failed (with data)</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {overview.attendanceRate?.present || 0}
            </div>
            <div className="text-sm text-gray-600">Present Records</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
