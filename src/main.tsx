import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { TaskProvider } from './context/TaskContext.tsx';
import { OrganizationProvider } from './context/OrganizationContext.tsx';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <OrganizationProvider>
      <TaskProvider>
        <App />
      </TaskProvider>
    </OrganizationProvider>
  </React.StrictMode>,
);
