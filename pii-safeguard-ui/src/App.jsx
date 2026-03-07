import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import AdminDashboard from './pages/AdminDashboard'
import FileUpload from './pages/FileUpload'
import ProcessingView from './pages/ProcessingView'
import ScanResults from './pages/ScanResults'
import FileManager from './pages/FileManager'
import AuditLog from './pages/AuditLog'
import UserManagement from './pages/UserManagement'

function ProtectedRoute({ children, adminOnly }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/user/upload" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="upload" element={<FileUpload />} />
          <Route path="processing" element={<ProcessingView />} />
          <Route path="files" element={<FileManager />} />
          <Route path="files/:id" element={<ScanResults />} />
          <Route path="audit" element={<AuditLog />} />
          <Route path="users" element={<UserManagement />} />
        </Route>
        <Route
          path="/user"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="upload" replace />} />
          <Route path="upload" element={<FileUpload />} />
          <Route path="processing" element={<ProcessingView />} />
          <Route path="files" element={<FileManager />} />
          <Route path="files/:id" element={<ScanResults />} />
        </Route>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
