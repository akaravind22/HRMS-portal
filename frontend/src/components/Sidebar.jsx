import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  PlusCircle,
  FileSpreadsheet,
  CheckSquare,
  History,
  Users,
  BarChart3,
  Briefcase,
  User,
  Shield,
  Layers
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { role, user } = useAuth();

  // Navigation Links based on User Role
  const getNavLinks = () => {
    if (role === 'hr_admin') {
      return [
        { label: 'Dashboard', path: '/hr/dashboard', icon: LayoutDashboard },
        { label: 'Employees', path: '/hr/employees', icon: Users },
        { label: 'Work Logs', path: '/hr/worklogs', icon: FileSpreadsheet },
        { label: 'Approvals', path: '/hr/approvals', icon: CheckSquare },
        { label: 'Approval History', path: '/hr/approval-history', icon: History },
        { label: 'Reports', path: '/hr/reports', icon: BarChart3 },
        { label: 'Projects', path: '/hr/projects', icon: Layers },
        { label: 'My Profile', path: '/profile', icon: User }
      ];
    }

    if (role === 'manager') {
      return [
        { label: 'Dashboard', path: '/manager/dashboard', icon: LayoutDashboard },
        { label: 'Pending Approvals', path: '/manager/approvals', icon: CheckSquare },
        { label: 'Approval History', path: '/manager/approval-history', icon: History },
        { label: 'Team Work Logs', path: '/manager/team-logs', icon: Users },
        { label: 'Reports', path: '/manager/reports', icon: BarChart3 },
        { label: 'Profile', path: '/profile', icon: User }
      ];
    }

    // Default: Employee
    return [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Daily Work Log', path: '/worklogs/new', icon: PlusCircle },
      { label: 'My Work Logs', path: '/worklogs', icon: FileSpreadsheet },
      { label: 'Profile', path: '/profile', icon: User }
    ];
  };

  const navLinks = getNavLinks();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.4)',
            zIndex: 40,
            display: 'block'
          }}
        />
      )}

      <aside
        style={{
          width: '260px',
          backgroundColor: '#ffffff',
          borderRight: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          transition: 'transform 0.3s ease',
          flexShrink: 0
        }}
      >
        {/* Brand / Logo */}
        <div
          style={{
            padding: '1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 6px -1px rgba(79, 70, 229, 0.3)'
            }}
          >
            <Briefcase size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: '-0.02em' }}>
              HRMS Portal
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--neutral-400)', fontWeight: 600 }}>
              Work Log & Approvals
            </div>
          </div>
        </div>

        {/* User Quick Role Tag */}
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-subtle)', background: 'var(--neutral-50)' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--neutral-800)' }}>
            {user?.name || 'User'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: role === 'hr_admin' ? '#86198f' : role === 'manager' ? '#0369a1' : '#4f46e5'
              }}
            >
              {role === 'hr_admin' ? 'HR Administrator' : role === 'manager' ? 'Team Manager' : 'Employee'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>•</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--neutral-500)' }}>{user?.employee_code}</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav style={{ flex: 1, padding: '1rem 0.75rem', overflowY: 'auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {navLinks.map((item, index) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={index}
                  to={item.path}
                  onClick={onClose}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.625rem 0.875rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: isActive ? 'var(--primary)' : 'var(--neutral-600)',
                    backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                    transition: 'var(--transition)'
                  })}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Footer info */}
        <div
          style={{
            padding: '1rem',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.725rem',
            color: 'var(--neutral-400)',
            textAlign: 'center'
          }}
        >
          HRMS Portal v2.0 • Secure Enterprise
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
