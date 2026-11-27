import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/commonServices';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Loading from '../components/Loading';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';

export const EmployeeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await dashboardService.getEmployeeDashboard();
        if (res.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('[EmployeeDashboard] Error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <Loading text="Loading your dashboard..." />;
  }

  const summary = data?.summary || {
    total_logs: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    draft: 0,
    monthly_hours: '0.0',
    weekly_hours: '0.0'
  };

  const weeklyChart = data?.weekly_chart || [];
  const maxWeeklyHours = Math.max(...weeklyChart.map((d) => d.hours), 8); // scale ceiling

  return (
    <div>
      {/* Header with Quick Action */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Welcome back, {user?.name}!</h1>
          <p className="page-header-subtitle">
            Here is the live overview of your daily work logs, working hours, and approval status.
          </p>
        </div>
        <div className="page-actions">
          <button
            onClick={() => navigate('/worklogs/new')}
            className="btn btn-primary"
          >
            <PlusCircle size={18} />
            <span>Add Daily Work Log</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid-stats">
        <StatCard
          title="Total Work Logs"
          value={summary.total_logs}
          subtext={`${summary.draft} saved as drafts`}
          icon={FileText}
          color="var(--primary)"
          bg="var(--primary-light)"
        />
        <StatCard
          title="Pending Approval"
          value={summary.pending}
          subtext="Awaiting manager decision"
          icon={Clock}
          color="var(--warning)"
          bg="var(--warning-bg)"
        />
        <StatCard
          title="Approved Logs"
          value={summary.approved}
          subtext="Successfully approved"
          icon={CheckCircle2}
          color="var(--success)"
          bg="var(--success-bg)"
        />
        <StatCard
          title="Rejected Logs"
          value={summary.rejected}
          subtext="Need revision & resubmission"
          icon={XCircle}
          color="var(--danger)"
          bg="var(--danger-bg)"
        />
      </div>

      {/* Main Grid: Weekly Hours Chart + Monthly Working Hours */}
      <div className="grid-two-col" style={{ marginBottom: '2rem' }}>
        {/* Weekly Working Hours Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Calendar size={18} color="var(--primary)" />
                Current Week Working Hours
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginTop: '2px' }}>
                Daily hours logged over the last 7 days (Total: <strong>{summary.weekly_hours} hrs</strong>)
              </p>
            </div>
          </div>

          <div className="hours-chart-container">
            {weeklyChart.map((item, index) => {
              const heightPercent = maxWeeklyHours > 0 ? (item.hours / maxWeeklyHours) * 100 : 0;
              return (
                <div key={index} className="chart-bar-group">
                  <div className="chart-bar-track">
                    <div
                      className="chart-bar-fill"
                      style={{ height: `${Math.max(heightPercent, 3)}%` }}
                    >
                      {item.hours > 0 && (
                        <span className="chart-bar-tooltip">{item.hours}h</span>
                      )}
                    </div>
                  </div>
                  <span className="chart-bar-label">{item.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly Working Summary */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="card-header">
              <h3 className="card-title">
                <Clock size={18} color="var(--primary)" />
                Monthly Hours
              </h3>
            </div>
            <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
              <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
                {summary.monthly_hours}
              </div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-600)', marginTop: '0.5rem' }}>
                Hours Logged This Month
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--neutral-400)', marginTop: '0.25rem' }}>
                Standard target: 160 hrs / month
              </p>
            </div>
          </div>

          <div
            style={{
              padding: '1rem',
              backgroundColor: 'var(--neutral-50)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--neutral-600)' }}>Progress to Target</span>
              <strong>{Math.min(Math.round((parseFloat(summary.monthly_hours) / 160) * 100), 100)}%</strong>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'var(--neutral-200)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.min((parseFloat(summary.monthly_hours) / 160) * 100, 100)}%`,
                  background: 'var(--primary)',
                  borderRadius: '4px'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Work Logs & Recent Activities */}
      <div className="grid-two-col">
        {/* Recent Work Logs */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Work Logs</h3>
            <button
              onClick={() => navigate('/worklogs')}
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
              View All <ArrowRight size={14} />
            </button>
          </div>

          {data?.recent_logs?.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--neutral-400)', fontSize: '0.875rem' }}>
              No work logs created yet. Click "Add Daily Work Log" above.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data?.recent_logs?.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.875rem 1rem',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    transition: 'var(--transition)'
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-900)' }} className="text-truncate">
                        {log.task_title}
                      </span>
                      <StatusBadge status={log.approval_status} />
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'flex', gap: '0.75rem' }}>
                      <span>{log.work_date}</span>
                      <span>•</span>
                      <span>{log.project_name}</span>
                      <span>•</span>
                      <span>{log.hours_worked} hrs</span>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate(`/worklogs`)}
                    className="btn btn-secondary btn-sm"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Activities</h3>
          </div>

          {data?.recent_activities?.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--neutral-400)', fontSize: '0.875rem' }}>
              No activity logs yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data?.recent_activities?.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '0.75rem',
                    backgroundColor: 'var(--neutral-50)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <p style={{ fontSize: '0.8125rem', color: 'var(--neutral-800)', lineHeight: 1.4 }}>
                    {item.message}
                  </p>
                  <span style={{ fontSize: '0.7rem', color: 'var(--neutral-400)', display: 'block', marginTop: '4px' }}>
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
