import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from 'antd'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import RepairList from './pages/RepairList'
import RepairDetail from './pages/RepairDetail'
import CreateRepair from './pages/CreateRepair'
import AdminDashboard from './pages/AdminDashboard'
import Profile from './pages/Profile'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'

const { Content } = Layout

const PrivateRoute = ({ children }) => {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" />
}

const AppContent = () => {
  const { user } = useAuth()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {user && <Navbar />}
      <Content style={{ padding: '24px', marginTop: user ? '64px' : 0 }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                {user?.role === 'admin' ? <AdminDashboard /> : <Dashboard />}
              </PrivateRoute>
            }
          />
          <Route
            path="/repairs"
            element={
              <PrivateRoute>
                <RepairList />
              </PrivateRoute>
            }
          />
          <Route
            path="/repairs/create"
            element={
              <PrivateRoute>
                <CreateRepair />
              </PrivateRoute>
            }
          />
          <Route
            path="/repairs/:id"
            element={
              <PrivateRoute>
                <RepairDetail />
              </PrivateRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <Profile />
              </PrivateRoute>
            }
          />
        </Routes>
      </Content>
    </Layout>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  )
}

export default App
