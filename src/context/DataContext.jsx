import { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';

const DataContext = createContext();

const API_BASE_URL = 'http://localhost:3002/api';

// Initial state
const initialState = {
  students: [],
  analytics: {
    overview: null,
    topPerformers: [],
    subjectAverages: [],
    gradeDistribution: [],
    classPerformance: [],
    monthlyTrends: [],
    recentActivity: []
  },
  predictions: {
    riskAssessment: [],
    subjectDifficulty: [],
    classTrends: null
  },
  loading: {
    students: false,
    analytics: false,
    predictions: false
  },
  error: null
};

// Action types
const ActionTypes = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_STUDENTS: 'SET_STUDENTS',
  SET_ANALYTICS: 'SET_ANALYTICS',
  SET_PREDICTIONS: 'SET_PREDICTIONS',
  ADD_STUDENT: 'ADD_STUDENT',
  UPDATE_STUDENT: 'UPDATE_STUDENT',
  DELETE_STUDENT: 'DELETE_STUDENT'
};

// Reducer
const dataReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.type]: action.payload.loading
        }
      };
    
    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: {
          students: false,
          analytics: false,
          predictions: false
        }
      };
    
    case ActionTypes.SET_STUDENTS:
      return {
        ...state,
        students: action.payload,
        loading: { ...state.loading, students: false }
      };
    
    case ActionTypes.SET_ANALYTICS:
      return {
        ...state,
        analytics: {
          ...state.analytics,
          ...action.payload
        },
        loading: { ...state.loading, analytics: false }
      };
    
    case ActionTypes.SET_PREDICTIONS:
      return {
        ...state,
        predictions: {
          ...state.predictions,
          ...action.payload
        },
        loading: { ...state.loading, predictions: false }
      };
    
    case ActionTypes.ADD_STUDENT:
      return {
        ...state,
        students: [...state.students, action.payload]
      };
    
    case ActionTypes.UPDATE_STUDENT:
      return {
        ...state,
        students: state.students.map(student =>
          student.student_id === action.payload.student_id
            ? { ...student, ...action.payload }
            : student
        )
      };
    
    case ActionTypes.DELETE_STUDENT:
      return {
        ...state,
        students: state.students.filter(
          student => student.student_id !== action.payload
        )
      };
    
    default:
      return state;
  }
};

// Provider component
export const DataProvider = ({ children }) => {
  const [state, dispatch] = useReducer(dataReducer, initialState);

  // API functions
  const api = {
    // Students
    fetchStudents: async () => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: { type: 'students', loading: true } });
      try {
        const response = await axios.get(`${API_BASE_URL}/students`);
        dispatch({ type: ActionTypes.SET_STUDENTS, payload: response.data });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
      }
    },

    fetchStudent: async (studentId) => {
      try {
        const response = await axios.get(`${API_BASE_URL}/students/${studentId}`);
        return response.data;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    addStudent: async (studentData) => {
      try {
        const response = await axios.post(`${API_BASE_URL}/students`, studentData);
        dispatch({ type: ActionTypes.ADD_STUDENT, payload: response.data });
        return response.data;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    updateStudent: async (studentId, studentData) => {
      try {
        const response = await axios.put(`${API_BASE_URL}/students/${studentId}`, studentData);
        dispatch({ type: ActionTypes.UPDATE_STUDENT, payload: { student_id: studentId, ...studentData } });
        return response.data;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    deleteStudent: async (studentId) => {
      try {
        await axios.delete(`${API_BASE_URL}/students/${studentId}`);
        dispatch({ type: ActionTypes.DELETE_STUDENT, payload: studentId });
        // Refresh analytics since student changes can affect aggregates
        await api.fetchAnalytics();
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    // Clear all students and related data
    clearAllStudents: async () => {
      try {
        await axios.delete(`${API_BASE_URL}/students/all/clear`);
        dispatch({ type: ActionTypes.SET_STUDENTS, payload: [] });
        // Refresh analytics to reflect cleared data
        await api.fetchAnalytics();
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    // Analytics
    fetchAnalytics: async () => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: { type: 'analytics', loading: true } });
      try {
        const [
          overview,
          topPerformers,
          subjectAverages,
          gradeDistribution,
          classPerformance,
          monthlyTrends,
          recentActivity
        ] = await Promise.all([
          axios.get(`${API_BASE_URL}/analytics/overview`),
          axios.get(`${API_BASE_URL}/analytics/top-performers`),
          axios.get(`${API_BASE_URL}/analytics/subject-averages`),
          axios.get(`${API_BASE_URL}/analytics/grade-distribution`),
          axios.get(`${API_BASE_URL}/analytics/class-performance`),
          axios.get(`${API_BASE_URL}/analytics/monthly-trends`),
          axios.get(`${API_BASE_URL}/analytics/recent-activity?limit=10`)
        ]);

        dispatch({
          type: ActionTypes.SET_ANALYTICS,
          payload: {
            overview: overview.data,
            topPerformers: topPerformers.data,
            subjectAverages: subjectAverages.data,
            gradeDistribution: gradeDistribution.data,
            classPerformance: classPerformance.data,
            monthlyTrends: monthlyTrends.data,
            recentActivity: recentActivity.data
          }
        });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
      }
    },

    // Predictions
    fetchPredictions: async () => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: { type: 'predictions', loading: true } });
      try {
        const [riskAssessment, subjectDifficulty] = await Promise.all([
          axios.get(`${API_BASE_URL}/predictions/risk-assessment`),
          axios.get(`${API_BASE_URL}/predictions/subject-difficulty`)
        ]);

        dispatch({
          type: ActionTypes.SET_PREDICTIONS,
          payload: {
            riskAssessment: riskAssessment.data,
            subjectDifficulty: subjectDifficulty.data
          }
        });
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
      }
    },

    predictPerformance: async (studentId, semester, academicYear) => {
      try {
        const response = await axios.post(`${API_BASE_URL}/predictions/predict-performance`, {
          studentId,
          semester,
          academicYear
        });
        return response.data;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    // Upload
    uploadFile: async (file, type) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);

      console.log('Uploading file:', file.name, 'Type:', type);
      console.log('API URL:', `${API_BASE_URL}/upload/csv`);

      try {
        const response = await axios.post(`${API_BASE_URL}/upload/csv`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        console.log('Upload response:', response.data);
        // Refresh analytics to reflect newly imported data (marks/attendance)
        await api.fetchAnalytics();
        return response.data;
      } catch (error) {
        console.error('Upload error:', error);
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },

    downloadTemplate: async (type) => {
      try {
        const response = await axios.get(`${API_BASE_URL}/upload/template/${type}`, {
          responseType: 'blob'
        });
        return response.data;
      } catch (error) {
        dispatch({ type: ActionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    }
  };

  // Load initial data
  useEffect(() => {
    api.fetchStudents();
    api.fetchAnalytics();
    api.fetchPredictions();
  }, []);

  const value = {
    ...state,
    api
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};

// Hook to use the context
export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
