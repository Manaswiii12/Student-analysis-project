# Student Performance Data Engineering Pipeline

A comprehensive data engineering project that collects, processes, stores, and analyzes academic information of students from multiple sources. The system integrates data such as student details, marks, and attendance to build a comprehensive view of academic performance.

## 🚀 Features

### Data Engineering Pipeline
- **ETL Process**: Extract, Transform, Load pipeline for data ingestion
- **Automated Data Processing**: CSV file upload and processing
- **Data Validation**: Input validation and error handling
- **Database Management**: SQLite database with optimized queries

### Analytics Dashboard
- **Real-time Analytics**: Live performance metrics and statistics
- **Interactive Charts**: Grade distribution, performance trends, and correlations
- **Top Performers**: Student ranking and achievement tracking
- **Class Performance**: Comparative analysis across classes and sections

### Predictive Analytics
- **Performance Prediction**: AI-powered student outcome forecasting
- **Risk Assessment**: Early identification of at-risk students
- **Subject Difficulty Analysis**: Difficulty scoring and pass rate analysis
- **Trend Analysis**: Historical performance pattern recognition

### Modern UI/UX
- **Responsive Design**: Mobile-first, responsive interface
- **Dark/Light Theme**: Modern design with Tailwind CSS
- **Interactive Components**: Real-time data visualization
- **User-friendly Interface**: Intuitive navigation and data management

## 🛠️ Technology Stack

### Frontend
- **React 19**: Modern React with hooks and context
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Data visualization library
- **Lucide React**: Modern icon library
- **Axios**: HTTP client for API calls

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web application framework
- **SQLite**: Lightweight database
- **Multer**: File upload handling
- **CSV Parser**: Data processing library

### Data Science
- **ML-Matrix**: Machine learning utilities
- **ML-Regression**: Linear regression for predictions
- **Moment.js**: Date manipulation
- **Lodash**: Utility functions

## 📊 Database Schema

### Core Tables
- **Students**: Student information and demographics
- **Subjects**: Subject details and credits
- **Marks**: Academic performance records
- **Attendance**: Attendance tracking data
- **Performance Analytics**: Precomputed analytics for faster queries

### Key Features
- **Indexed Queries**: Optimized database performance
- **Data Integrity**: Foreign key constraints and validation
- **Scalable Design**: Normalized schema for growth

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd datadrivenanalysis
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development servers**
   ```bash
   # Start both frontend and backend
   npm run dev:full
   
   # Or start individually
   npm run dev      # Frontend only
   npm run server   # Backend only
   ```

4. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

### Environment Setup

The application uses default configurations. For production deployment:

1. Set environment variables
2. Configure database connection
3. Update API endpoints in frontend

## 📁 Project Structure

```
datadrivenanalysis/
├── src/
│   ├── components/          # Reusable UI components
│   ├── pages/               # Main application pages
│   ├── context/             # React context for state management
│   └── assets/              # Static assets
├── server/
│   ├── routes/              # API route handlers
│   ├── database/            # Database initialization
│   └── uploads/              # File upload directory
├── public/                  # Public assets
└── package.json             # Dependencies and scripts
```

## 🔧 API Endpoints

### Students
- `GET /api/students` - Get all students
- `GET /api/students/:id` - Get student by ID
- `POST /api/students` - Add new student
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student

### Analytics
- `GET /api/analytics/overview` - Get overview statistics
- `GET /api/analytics/top-performers` - Get top performers
- `GET /api/analytics/subject-averages` - Subject-wise averages
- `GET /api/analytics/grade-distribution` - Grade distribution
- `GET /api/analytics/class-performance` - Class performance

### Predictions
- `POST /api/predictions/predict-performance` - Predict student performance
- `GET /api/predictions/risk-assessment` - Student risk assessment
- `GET /api/predictions/subject-difficulty` - Subject difficulty analysis

### Upload
- `POST /api/upload/csv` - Upload CSV files
- `GET /api/upload/template/:type` - Download CSV templates

## 📈 Data Flow

1. **Data Ingestion**: CSV files uploaded via web interface
2. **Data Processing**: ETL pipeline validates and transforms data
3. **Data Storage**: Processed data stored in SQLite database
4. **Analytics Engine**: Real-time analytics and insights generation
5. **Predictive Models**: ML algorithms for performance prediction
6. **Visualization**: Interactive charts and dashboards

## 🎯 Key Features Explained

### ETL Pipeline
- **Extract**: CSV file parsing and validation
- **Transform**: Data cleaning, formatting, and enrichment
- **Load**: Database insertion with error handling

### Predictive Analytics
- **Linear Regression**: Performance trend analysis
- **Risk Scoring**: Multi-factor risk assessment
- **Confidence Intervals**: Prediction reliability metrics

### Real-time Analytics
- **Live Updates**: Real-time data refresh
- **Interactive Charts**: Dynamic data visualization
- **Performance Metrics**: Key performance indicators

## 🔒 Security Features

- **Input Validation**: Server-side data validation
- **File Type Checking**: CSV file format verification
- **Error Handling**: Comprehensive error management
- **Data Sanitization**: SQL injection prevention

## 📱 Responsive Design

- **Mobile-First**: Optimized for mobile devices
- **Tablet Support**: Responsive tablet layouts
- **Desktop Enhanced**: Full-featured desktop experience
- **Cross-Browser**: Compatible with modern browsers

## 🚀 Deployment

### Development
```bash
npm run dev:full
```

### Production Build
```bash
npm run build
npm run preview
```

### Docker Deployment
```dockerfile
# Dockerfile example
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "run", "server"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- React team for the amazing framework
- Tailwind CSS for the utility-first CSS
- Recharts for data visualization
- SQLite for lightweight database solution

## 📞 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

---

**Built with ❤️ for educational data engineering**