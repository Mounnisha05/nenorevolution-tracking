import React, { useState } from 'react';
import { useOrganization } from '../context/OrganizationContext';
import { Layers, FolderTree, Plus, Trash2, Mic, X } from 'lucide-react';

const OrganizationTab: React.FC = () => {
  const { departments, addDepartment, deleteDepartment, addDivision, removeDivision } = useOrganization();

  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptIcon, setNewDeptIcon] = useState('🏢');
  const [newDivInputs, setNewDivInputs] = useState<Record<string, string>>({});

  const handleAddDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    addDepartment({
      id: newDeptName.trim(),
      label: newDeptName.trim(),
      icon: newDeptIcon,
      divisions: []
    });
    setNewDeptName('');
    setNewDeptIcon('🏢');
  };

  const handleAddDivision = (deptId: string) => {
    const divName = newDivInputs[deptId]?.trim();
    if (!divName) return;
    addDivision(deptId, divName);
    setNewDivInputs(prev => ({ ...prev, [deptId]: '' }));
  };

  const cardStyle = {
    background: '#ffffff',
    borderRadius: '24px',
    padding: '24px',
    boxShadow: '0 12px 40px rgba(142,84,233,0.08)',
    border: '1px solid rgba(142,84,233,0.1)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.5s ease-out' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', color: 'var(--color-primary-dark)', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={24} /> Organization Architecture
          </h2>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            Manage the highly scalable 7-spoke ERP hierarchy. Add departments or divisions dynamically.
          </p>
        </div>
      </div>

      {/* Add New Department */}
      <div style={{ ...cardStyle, background: 'linear-gradient(135deg, rgba(142,84,233,0.03), rgba(200,162,200,0.03))' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', margin: '0 0 16px 0' }}>Add New Department</h3>
        <form onSubmit={handleAddDepartment} style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select 
              className="neo-input" 
              value={newDeptIcon} 
              onChange={e => setNewDeptIcon(e.target.value)}
              style={{ width: '60px', padding: '10px', fontSize: '1.2rem', textAlign: 'center' }}
            >
              <option value="🏢">🏢</option>
              <option value="💻">💻</option>
              <option value="🏭">🏭</option>
              <option value="🤝">🤝</option>
              <option value="💰">💰</option>
              <option value="📣">📣</option>
              <option value="🎨">🎨</option>
              <option value="🧠">🧠</option>
              <option value="⚖️">⚖️</option>
              <option value="🌍">🌍</option>
              <option value="🚀">🚀</option>
              <option value="📦">📦</option>
            </select>
          </div>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px', display: 'flex' }}>
            <input 
              className="neo-input" 
              placeholder="Department Name (e.g., Marketing, Sales)" 
              value={newDeptName}
              onChange={e => setNewDeptName(e.target.value)}
              style={{ flex: 1, paddingRight: '50px' }}
            />
            <button type="button" style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-primary-dark)' }}>
              <Mic size={18} />
            </button>
          </div>
          <button type="submit" className="neo-button primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plus size={16} /> Add Department
          </button>
        </form>
      </div>

      {/* Departments List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
        {departments.map(dept => (
          <div key={dept.id} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Dept Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(142,84,233,0.1)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.8rem' }}>{dept.icon}</span>
                <span style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--color-primary-dark)' }}>{dept.label}</span>
              </div>
              <button 
                onClick={() => { if (window.confirm('Are you sure you want to delete this department?')) deleteDepartment(dept.id); }}
                style={{ background: 'none', border: 'none', color: '#EF476F', cursor: 'pointer', padding: '6px', borderRadius: '8px' }}
              >
                <Trash2 size={18} />
              </button>
            </div>

            {/* Divisions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FolderTree size={14} /> Divisions ({dept.divisions.length})
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {dept.divisions.map(div => (
                  <div key={div} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(142,84,233,0.06)', border: '1px solid rgba(142,84,233,0.15)', padding: '4px 10px', borderRadius: '16px', fontSize: '0.85rem', color: 'var(--color-text-main)' }}>
                    <span>{div}</span>
                    <button 
                      onClick={() => removeDivision(dept.id, div)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Division Input */}
            <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '12px' }}>
              <input 
                className="neo-input" 
                placeholder="New division name..." 
                value={newDivInputs[dept.id] || ''}
                onChange={e => setNewDivInputs(p => ({ ...p, [dept.id]: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && handleAddDivision(dept.id)}
                style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
              />
              <button 
                className="neo-button primary" 
                onClick={() => handleAddDivision(dept.id)}
                style={{ padding: '8px 12px', fontSize: '0.85rem' }}
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrganizationTab;
