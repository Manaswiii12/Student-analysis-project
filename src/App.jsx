import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Analytics from './pages/Analytics';
import DataUpload from './pages/DataUpload';
import Predictions from './pages/Predictions';
import { DataProvider } from './context/DataContext';
import './App.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <DataProvider>
      <Router>
        <div className="flex min-h-screen bg-gray-50">
          <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
          
          <div className={`flex-1 transition-all duration-300 lg:ml-0 ${sidebarOpen ? 'ml-64' : 'ml-0'}`}>
            <div className="p-6 min-h-screen">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/students" element={<Students />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/upload" element={<DataUpload />} />
                <Route path="/predictions" element={<Predictions />} />
              </Routes>
            </div>
          </div>
        </div>
      </Router>
    </DataProvider>
  );
}

export default App;
