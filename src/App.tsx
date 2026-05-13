import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import OverallProgress from './components/OverallProgress';
import Dashboard from './components/Dashboard';
import TaskBoard from './components/TaskBoard';
import OrganizationTab from './components/OrganizationTab';
import MemberShareView from './pages/MemberShareView';

function MainApp() {
  const [activeTab, setActiveTab] = useState<'Dashboard' | 'Tasks' | 'Organization'>('Dashboard');

  return (
    <div className="app-container">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="text-gradient">Nenorevolution Tracker</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Monitor your tasks through the enterprise ecosystem.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', background: 'var(--color-bg-base)', padding: '4px', borderRadius: 'var(--radius-pill)', boxShadow: 'var(--shadow-inset)' }}>
          {[
            { id: 'Dashboard', label: 'Dashboard' },
            { id: 'Tasks', label: 'Task Board' },
            { id: 'Organization', label: 'Organization' },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '8px 24px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                background: activeTab === tab.id ? 'var(--color-card-bg)' : 'transparent',
                color: activeTab === tab.id ? 'var(--color-primary-dark)' : 'var(--color-text-muted)',
                fontWeight: activeTab === tab.id ? 600 : 500,
                boxShadow: activeTab === tab.id ? 'var(--shadow-soft)' : 'none',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <OverallProgress />
      
      <div style={{ marginTop: '24px' }}>
        {activeTab === 'Dashboard' && <Dashboard />}
        {activeTab === 'Tasks' && <TaskBoard />}
        {activeTab === 'Organization' && <OrganizationTab />}
      </div>
    </div>
  );
}

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainApp />} />
        <Route path="/share/:memberId" element={<MemberShareView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
