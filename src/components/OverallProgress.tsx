import React from 'react';
import { useTasks } from '../context/TaskContext';

const OverallProgress: React.FC = () => {
  const { overallProgress } = useTasks();

  return (
    <div className="glass-card" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0 }}>Nenorevolution Progress</h3>
        <span style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>{Math.round(overallProgress)}%</span>
      </div>
      <div style={{ height: '16px', backgroundColor: 'rgba(255, 255, 255, 0.5)', borderRadius: 'var(--radius-pill)', overflow: 'hidden', boxShadow: 'var(--shadow-inset)' }}>
        <div 
          style={{ 
            height: '100%', 
            width: `${overallProgress}%`, 
            background: 'linear-gradient(90deg, var(--color-primary), var(--color-gold))',
            transition: 'width 0.5s ease-out'
          }} 
        />
      </div>
    </div>
  );
};

export default OverallProgress;
