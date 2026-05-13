import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { DepartmentDef } from '../types';
import { INITIAL_DEPARTMENTS } from '../types';

interface OrganizationContextType {
  departments: DepartmentDef[];
  addDepartment: (dept: DepartmentDef) => void;
  updateDepartment: (id: string, updates: Partial<DepartmentDef>) => void;
  deleteDepartment: (id: string) => void;
  addDivision: (deptId: string, divisionName: string) => void;
  removeDivision: (deptId: string, divisionName: string) => void;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);
const LOCAL_STORAGE_KEY = 'nenorevolution_organization';

export const OrganizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [departments, setDepartments] = useState<DepartmentDef[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
      return INITIAL_DEPARTMENTS;
    } catch (e) {
      console.error('Failed to load organization data', e);
      return INITIAL_DEPARTMENTS;
    }
  });

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(departments));
  }, [departments]);

  const addDepartment = (dept: DepartmentDef) => {
    setDepartments(prev => [...prev, dept]);
  };

  const updateDepartment = (id: string, updates: Partial<DepartmentDef>) => {
    setDepartments(prev => prev.map(d => (d.id === id ? { ...d, ...updates } : d)));
  };

  const deleteDepartment = (id: string) => {
    setDepartments(prev => prev.filter(d => d.id !== id));
  };

  const addDivision = (deptId: string, divisionName: string) => {
    setDepartments(prev => prev.map(d => {
      if (d.id === deptId) {
        if (d.divisions.includes(divisionName)) return d;
        return { ...d, divisions: [...d.divisions, divisionName] };
      }
      return d;
    }));
  };

  const removeDivision = (deptId: string, divisionName: string) => {
    setDepartments(prev => prev.map(d => {
      if (d.id === deptId) {
        return { ...d, divisions: d.divisions.filter(div => div !== divisionName) };
      }
      return d;
    }));
  };

  return (
    <OrganizationContext.Provider value={{ departments, addDepartment, updateDepartment, deleteDepartment, addDivision, removeDivision }}>
      {children}
    </OrganizationContext.Provider>
  );
};

export const useOrganization = () => {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
};
