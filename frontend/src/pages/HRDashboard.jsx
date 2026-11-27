import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService } from '../services/commonServices';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Loading from '../components/Loading';
import {
  Users,
  UserCheck,
  Shield,
  Clock,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  BarChart3,
  UserPlus,
  ArrowRight,
  Building
} from 'lucide-react';

export const HRDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchHRDashboard = async () => {
      try {
        const res = await dashboardService.getHRDashboard();
        if (res.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('[HRDashboard] Error:', err);
        toast.error('Failed to load HR dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchHRDashboard();
  }, []);

  if (loading) {
    return <Loading text="Loading HR administration portal..." />;
  }

  const summary = data?.summary || {
    total_employees: 0,
    active_employees: 0,
    managers: 0,
    pending_approvals: 0,
    total_logs_this_month: 0,
    approved_logs: 0,
    rejected_logs: 0,
    total_hours_this_month: '0.0'
  };

  const departments = data?.department_distribution || [];
  const recentLogs = data?.recent_logs || [];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">HR Administrator Dashboard</h1>
          <p className="page-header-subtitle">
            Enterprise overview of employee headcount, department workload, pending approval queues, and work analytics.
          </p>
        </div>
        <div className="page-actions">
          <button
            onClick={() => navigate('/hr/employees')}
            className="btn btn-secondary"
          >
            <Users size={16} /> Manage Employees
          </button>
          <button
            onClick={() => navigate('/hr/reports')}
            className="btn btn-primary"
          >
            <BarChart3 size={16} /> Generate Reports
          </button>
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid-stats">
        <StatCard
          title="Total Employees"
          value={summary.total_employees}
          subtext={`${summary.active_employees} active accounts`}
          icon={Users}
          color="var(--primary)"
          bg="var(--primary-light)"
        />
        <StatCard
          title="Active Managers"
          value={summary.managers}
          subtext="Team leads & reviewers"
          icon={Shield}
          color="#0284c7"
          bg="#e0f2fe"
        />
        <StatCard
          title="Pending Approvals"
          value={summary.pending_approvals}
          subtext="Company-wide queue"
          icon={Clock}
          color="var(--warning)"
          bg="var(--warning-bg)"
        />
        <StatCard
          title="Work Logs This Month"
          value={summary.total_logs_this_month}
          subtext={`${summary.total_hours_this_month} total hours`}
          icon={FileSpreadsheet}
          color="#8b5cf6"
          bg="#f5f3ff"
        />
        <StatCard
          title="Approved Logs"
          value={summary.approved_logs}
          subtext="Approved this month"
          icon={CheckCircle2}
          color="var(--success)"
          bg="var(--success-bg)"
        />
        <StatCard
          title="Rejected Logs"
          value={summary.rejected_logs}
          subtext="Returned for revision"
          icon={XCircle}
          color="var(--danger)"
          bg="var(--danger-bg)"
        />
      </div>

      {/* Grid: Department Distribution + Recent Submissions */}
      <div className="grid-two-col" style={{ marginBottom: '2rem' }}>
        {/* Department Breakdown */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Building size={18} color="var(--primary)" />
              Headcount by Department
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {departments.map((dept, idx) => {
              const percentage = summary.active_employees > 0
                ? Math.round((dept.employee_count / summary.active_employees) * 100)
                : 0;

              return (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.375rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--neutral-800)' }}>{dept.department}</span>
                    <span style={{ color: 'var(--neutral-500)', fontSize: '0.8125rem' }}>
                      <strong>{dept.employee_count}</strong> employees ({percentage}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--neutral-100)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${percentage}%`,
                        background: 'var(--primary)',
                        borderRadius: '4px'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Operations & Approvals Status */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Approval Queue Status</h3>
            <button
              onClick={() => navigate('/hr/approvals')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              Review Queue <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ padding: '1.5rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: summary.pending_approvals > 0 ? 'var(--warning)' : 'var(--success)' }}>
              {summary.pending_approvals}
            </div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)', marginTop: '0.25rem' }}>
              Pending Submissions Awaiting Manager Action
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--neutral-400)', marginTop: '0.5rem', maxWidth: '300px', margin: '0.5rem auto 1.5rem' }}>
              HR Administrators can monitor, review, and act on pending work logs across any department.
            </p>

            <button
              onClick={() => navigate('/hr/approvals')}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Open Approvals Manager
            </button>
          </div>
        </div>
      </div>

      {/* Recent System Work Logs */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent System Work Logs</h3>
          <button
            onClick={() => navigate('/hr/worklogs')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}
          >
            All Work Logs <ArrowRight size={14} />
          </button>
        </div>

        <div className="table-container" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Work Date</th>
                <th>Task Title</th>
                <th>Project</th>
                <th>Hours</th>
                <th>Approval Status</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{log.employee_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                      {log.employee_code} • {log.department}
                    </div>
                  </td>
                  <td>{log.work_date.split('T')[0]}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{log.task_title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>{log.task_category}</div>
                  </td>
                  <td>{log.project_name}</td>
                  <td><strong>{log.hours_worked}h</strong></td>
                  <td><StatusBadge status={log.approval_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HRDashboard;
