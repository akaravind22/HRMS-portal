import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/commonServices';
import { approvalService } from '../services/approvalService';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Loading from '../components/Loading';
import Modal from '../components/Modal';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Eye,
  Check,
  X,
  FileText,
  AlertCircle
} from 'lucide-react';

export const ManagerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  // Review & Approval Modals
  const [selectedLog, setSelectedLog] = useState(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await dashboardService.getManagerDashboard();
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('[ManagerDashboard] Error:', err);
      toast.error('Failed to load manager dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleOpenApprove = (log) => {
    setSelectedLog(log);
    setApprovalComments('');
    setIsApproveOpen(true);
  };

  const handleOpenReject = (log) => {
    setSelectedLog(log);
    setRejectionReason('');
    setIsRejectOpen(true);
  };

  const handleApproveConfirm = async () => {
    if (!selectedLog) return;
    setActionLoading(true);
    try {
      await approvalService.approveWorkLog(selectedLog.id, approvalComments);
      toast.success(`Work log for ${selectedLog.employee_name} approved successfully.`);
      setIsApproveOpen(false);
      setIsReviewOpen(false);
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve work log.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!selectedLog) return;
    if (!rejectionReason.trim()) {
      toast.error('Rejection reason is mandatory.');
      return;
    }
    setActionLoading(true);
    try {
      await approvalService.rejectWorkLog(selectedLog.id, rejectionReason.trim());
      toast.success(`Work log rejected. Employee has been notified.`);
      setIsRejectOpen(false);
      setIsReviewOpen(false);
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject work log.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <Loading text="Loading manager workspace..." />;
  }

  const summary = data?.summary || {
    total_team_members: 0,
    pending_approvals: 0,
    approved_this_month: 0,
    rejected_this_month: 0
  };

  const pendingSubmissions = data?.pending_submissions || [];
  const teamSummary = data?.team_summary || [];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Manager Dashboard</h1>
          <p className="page-header-subtitle">
            Overview of your assigned team members, pending timesheet reviews, and monthly approvals.
          </p>
        </div>
        <div className="page-actions">
          <button
            onClick={() => navigate('/manager/approvals')}
            className="btn btn-primary"
          >
            <Clock size={16} />
            <span>Review Pending Approvals ({summary.pending_approvals})</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid-stats">
        <StatCard
          title="Total Team Members"
          value={summary.total_team_members}
          subtext="Active assigned employees"
          icon={Users}
          color="var(--primary)"
          bg="var(--primary-light)"
        />
        <StatCard
          title="Pending Approvals"
          value={summary.pending_approvals}
          subtext="Submissions awaiting decision"
          icon={Clock}
          color="var(--warning)"
          bg="var(--warning-bg)"
        />
        <StatCard
          title="Approved This Month"
          value={summary.approved_this_month}
          subtext="Total logs approved"
          icon={CheckCircle2}
          color="var(--success)"
          bg="var(--success-bg)"
        />
        <StatCard
          title="Rejected This Month"
          value={summary.rejected_this_month}
          subtext="Returned for revision"
          icon={XCircle}
          color="var(--danger)"
          bg="var(--danger-bg)"
        />
      </div>

      {/* Pending Work Log Submissions Table */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Pending Submissions Awaiting Approval</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginTop: '2px' }}>
              Review and act on timesheets submitted by your direct reports.
            </p>
          </div>
          <button
            onClick={() => navigate('/manager/approvals')}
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
            View All ({summary.pending_approvals}) <ArrowRight size={14} />
          </button>
        </div>

        {pendingSubmissions.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--neutral-400)', fontSize: '0.875rem' }}>
            <CheckCircle2 size={36} color="var(--success)" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
            <strong>All caught up!</strong>
            <p style={{ marginTop: '0.25rem' }}>No pending work log submissions awaiting your approval.</p>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Work Date</th>
                  <th>Task Title</th>
                  <th>Project</th>
                  <th>Hours</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>
                        {log.employee_name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                        {log.employee_code} • {log.department}
                      </div>
                    </td>
                    <td>{log.work_date.split('T')[0]}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{log.task_title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
                        {log.description.length > 60 ? `${log.description.substring(0, 60)}...` : log.description}
                      </div>
                    </td>
                    <td>{log.project_name}</td>
                    <td>
                      <strong>{log.hours_worked}h</strong>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.375rem' }}>
                        <button
                          onClick={() => {
                            setSelectedLog(log);
                            setIsReviewOpen(true);
                          }}
                          className="btn-icon"
                          title="View complete details"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => handleOpenApprove(log)}
                          className="btn btn-success btn-sm"
                          title="Approve log"
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          onClick={() => handleOpenReject(log)}
                          className="btn btn-danger-outline btn-sm"
                          title="Reject log with reason"
                        >
                          <X size={14} /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Team Monthly Working Summary */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Team Work Summaries (This Month)</h3>
        </div>

        <div className="table-container" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Team Member</th>
                <th>Code</th>
                <th>Department</th>
                <th>Total Entries</th>
                <th>Total Hours</th>
                <th>Pending Review</th>
                <th>Approved Logs</th>
              </tr>
            </thead>
            <tbody>
              {teamSummary.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{m.name}</td>
                  <td>{m.employee_code}</td>
                  <td>{m.department}</td>
                  <td>{m.total_entries}</td>
                  <td>
                    <strong style={{ color: 'var(--primary)' }}>{parseFloat(m.total_hours).toFixed(1)} hrs</strong>
                  </td>
                  <td>
                    {m.pending_entries > 0 ? (
                      <span className="badge badge-pending">{m.pending_entries} pending</span>
                    ) : (
                      <span style={{ color: 'var(--neutral-400)', fontSize: '0.8125rem' }}>0</span>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-approved">{m.approved_entries} approved</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Review Modal */}
      <Modal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        title="Review Work Log Submission"
        maxWidth="680px"
        footer={
          <>
            <button onClick={() => setIsReviewOpen(false)} className="btn btn-secondary">
              Close
            </button>
            <button
              onClick={() => {
                setIsReviewOpen(false);
                handleOpenReject(selectedLog);
              }}
              className="btn btn-danger-outline"
            >
              <X size={15} /> Reject...
            </button>
            <button
              onClick={() => {
                setIsReviewOpen(false);
                handleOpenApprove(selectedLog);
              }}
              className="btn btn-success"
            >
              <Check size={15} /> Approve...
            </button>
          </>
        }
      >
        {selectedLog && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)', fontWeight: 600 }}>
                  SUBMISSION FOR {selectedLog.employee_name?.toUpperCase()}
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--neutral-900)' }}>
                  {selectedLog.task_title}
                </h3>
              </div>
              <StatusBadge status={selectedLog.approval_status} />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1rem',
                backgroundColor: 'var(--neutral-50)',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.25rem'
              }}
            >
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Employee</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.employee_name} ({selectedLog.employee_code})</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Department</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.department}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Project</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.project_name}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Work Date</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.work_date.split('T')[0]}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Category</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.task_category}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Hours Worked</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.hours_worked} hours</strong>
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)', marginBottom: '0.375rem' }}>
                Description
              </h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--neutral-800)', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                {selectedLog.description}
              </p>
            </div>

            {selectedLog.remarks && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)', marginBottom: '0.375rem' }}>
                  Remarks / Notes
                </h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>
                  {selectedLog.remarks}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve Confirmation Modal */}
      <Modal
        isOpen={isApproveOpen}
        onClose={() => setIsApproveOpen(false)}
        title="Confirm Work Log Approval"
        maxWidth="500px"
        footer={
          <>
            <button onClick={() => setIsApproveOpen(false)} className="btn btn-secondary" disabled={actionLoading}>
              Cancel
            </button>
            <button onClick={handleApproveConfirm} className="btn btn-success" disabled={actionLoading}>
              {actionLoading ? 'Approving...' : 'Confirm Approval'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--neutral-700)', marginBottom: '1rem' }}>
          Are you sure you want to approve this work log for <strong>{selectedLog?.employee_name}</strong> ({selectedLog?.hours_worked} hours)?
        </p>

        <div className="form-group">
          <label className="form-label">Approval Comments (Optional)</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. Great progress, well completed."
            value={approvalComments}
            onChange={(e) => setApprovalComments(e.target.value)}
          />
        </div>
      </Modal>

      {/* Reject Reason Modal (Mandatory) */}
      <Modal
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Reject Work Log Submission"
        maxWidth="500px"
        footer={
          <>
            <button onClick={() => setIsRejectOpen(false)} className="btn btn-secondary" disabled={actionLoading}>
              Cancel
            </button>
            <button onClick={handleRejectConfirm} className="btn btn-danger" disabled={actionLoading}>
              {actionLoading ? 'Rejecting...' : 'Reject Work Log'}
            </button>
          </>
        }
      >
        <div
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: 'var(--warning-bg)',
            border: '1px solid var(--warning-border)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.8125rem',
            color: 'var(--warning-text)'
          }}
        >
          <AlertCircle size={16} />
          <span>A clear rejection reason is mandatory so the employee can revise their log.</span>
        </div>

        <div className="form-group">
          <label className="form-label">
            Rejection Reason <span className="required">*</span>
          </label>
          <textarea
            rows="4"
            className="form-control"
            placeholder="Explain specifically what needs to be revised or clarified..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </div>
      </Modal>
    </div>
  );
};

export default ManagerDashboard;
