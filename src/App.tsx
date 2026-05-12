import { useState } from 'react';
import OverallProgress from './components/OverallProgress';
import Dashboard from './components/Dashboard';
import TaskBoard from './components/TaskBoard';

function App() {
  const [activeTab, setActiveTab] = useState<'Dashboard' | 'Tasks'>('Dashboard');

  return (
    <div className="app-container">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="text-gradient">Nenorevolution Tracker</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Monitor your tasks through the 5-stage nano-progress pipeline.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', background: 'var(--color-bg-base)', padding: '4px', borderRadius: 'var(--radius-pill)', boxShadow: 'var(--shadow-inset)' }}>
          <button 
            onClick={() => setActiveTab('Dashboard')}
            style={{
              padding: '8px 24px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              background: activeTab === 'Dashboard' ? 'var(--color-card-bg)' : 'transparent',
              color: activeTab === 'Dashboard' ? 'var(--color-primary-dark)' : 'var(--color-text-muted)',
              fontWeight: activeTab === 'Dashboard' ? 600 : 500,
              boxShadow: activeTab === 'Dashboard' ? 'var(--shadow-soft)' : 'none',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('Tasks')}
            style={{
              padding: '8px 24px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              background: activeTab === 'Tasks' ? 'var(--color-card-bg)' : 'transparent',
              color: activeTab === 'Tasks' ? 'var(--color-primary-dark)' : 'var(--color-text-muted)',
              fontWeight: activeTab === 'Tasks' ? 600 : 500,
              boxShadow: activeTab === 'Tasks' ? 'var(--shadow-soft)' : 'none',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
          >
            Task Board
          </button>
        </div>
      </header>

      <OverallProgress />
      
      {activeTab === 'Dashboard' ? <Dashboard /> : <TaskBoard />}
      
    </div>
  );
}

export default App;
