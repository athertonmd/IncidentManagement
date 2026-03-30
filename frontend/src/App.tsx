import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { RealApiProvider } from './context/RealApiProvider.js';
import { DemoApiProvider } from './context/DemoApiProvider.js';
import RequireAuth from './components/RequireAuth.js';
import DemoBanner from './components/DemoBanner.js';
import NavBar from './components/NavBar.js';
import LoginPage from './pages/LoginPage.js';
import DashboardPage from './pages/DashboardPage.js';
import NewIncidentPage from './pages/NewIncidentPage.js';
import ControlBoardPage from './pages/ControlBoardPage.js';
import GroupLibraryPage from './pages/GroupLibraryPage.js';
import MyTasksPage from './pages/MyTasksPage.js';
import AgentViewPage from './pages/AgentViewPage.js';
import GroupViewPage from './pages/GroupViewPage.js';

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

function ApiProviderWrapper({ children }: { children: React.ReactNode }) {
  if (IS_DEMO) return <DemoApiProvider>{children}</DemoApiProvider>;
  return <RealApiProvider>{children}</RealApiProvider>;
}

export default function App() {
  return (
    <AuthProvider>
      <ApiProviderWrapper>
        {IS_DEMO && <DemoBanner />}
        <NavBar />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RequireAuth><DashboardPage /></RequireAuth>} />
          <Route path="/incidents/new" element={<RequireAuth><NewIncidentPage /></RequireAuth>} />
          <Route path="/incidents/:id" element={<RequireAuth><ControlBoardPage /></RequireAuth>} />
          <Route path="/groups" element={<RequireAuth><GroupLibraryPage /></RequireAuth>} />
          <Route path="/my-tasks" element={<RequireAuth><MyTasksPage /></RequireAuth>} />
          <Route path="/agents/:agentId/workspace" element={<RequireAuth><AgentViewPage /></RequireAuth>} />
          <Route path="/groups/:groupId/workspace" element={<RequireAuth><GroupViewPage /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ApiProviderWrapper>
    </AuthProvider>
  );
}
