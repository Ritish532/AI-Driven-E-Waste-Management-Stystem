import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';

// Pages imports
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import FindCenters from './pages/FindCenters';
import AIGuide from './pages/AIGuide';
import About from './pages/About';
import EcoScanner from './pages/EcoScanner';
import Tracking from './pages/Tracking';
import Feedback from './pages/Feedback';
import DatasetCollector from './pages/DatasetCollector';

// Dashboards
import AdminDashboard from './pages/AdminDashboard';
import CollectorDashboard from './pages/CollectorDashboard';

// Pages placeholders
const NotFound = () => <div className="p-8 text-center pt-24 min-h-[80vh]"><h1 className="text-4xl text-primary font-bold">404 - Page Not Found</h1><p className="mt-4">Oops! This eco-friendly path leads nowhere.</p></div>;

function App() {
  return (
    <Router>
      <div className="flex min-h-screen relative bg-background">
        <Toaster position="top-center" toastOptions={{
          style: {
            background: '#1a291a',
            color: '#fff',
            border: '1px solid rgba(61, 220, 132, 0.3)',
          },
        }} />
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 md:ml-20 lg:ml-72 transition-all duration-500">
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/dashboard" element={
                <RoleRoute allowedRoles={['user']}>
                  <Dashboard />
                </RoleRoute>
              } />
              <Route path="/admin-dashboard" element={
                <RoleRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </RoleRoute>
              } />
              <Route path="/collector-dashboard" element={
                <RoleRoute allowedRoles={['collector']}>
                  <CollectorDashboard />
                </RoleRoute>
              } />
              <Route path="/centers" element={<FindCenters />} />
              <Route path="/ai-guide" element={<AIGuide />} />
              <Route path="/about" element={<About />} />
              <Route path="/scanner" element={<EcoScanner />} />
              <Route path="/track" element={
                <RoleRoute allowedRoles={['user', 'admin', 'collector']}>
                  <Tracking />
                </RoleRoute>
              } />
              <Route path="/feedback" element={
                <RoleRoute allowedRoles={['user', 'admin', 'collector']}>
                  <Feedback />
                </RoleRoute>
              } />
              <Route path="/dataset-lab" element={
                <RoleRoute allowedRoles={['admin', 'collector']}>
                  <DatasetCollector />
                </RoleRoute>
              } />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </Router>
  );
}

export default App;
