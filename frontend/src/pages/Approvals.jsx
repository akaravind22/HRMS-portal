import React, { useState, useEffect } from 'react';
import { approvalService } from '../services/approvalService';
import { employeeService } from '../services/employeeService';
import { projectService } from '../services/commonServices';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import {
  Check,
  X,
  Eye,
  AlertCircle,
  Filter,
  Search,
  Calendar,
  Briefcase
} from 'lucide-react';

export const Approvals = () => {
  const toast = useToast();

  const [pendingLogs, setPendingLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);

  // Modals
  const [selectedLog, setSelectedLog] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Load Dropdown Options
  useEffect(() => {
    employeeService.getEmployees().then((res) => {
      if (res.success) setEmployees(res.employees || []);
    });
    projectService.getProjects().then((res) => {
      if (res.success) setProjects(res.projects || []);
    });
  }, []);

  // Fetch Pending Approvals
  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await approvalService.getPendingApprovals({
        employee_id: employeeFilter,
        project_id: projectFilter,
        date_from: dateFrom,
        date_to: dateTo
      });
      if (res.success) {
        setPendingLogs(res.pending_approvals || []);
      }
    } catch (err) {
      console.error('[Approvals] Error:', err);
      toast.error('Failed to load pending approvals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, [employeeFilter, projectFilter, dateFrom, dateTo]);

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
      setIsDetailOpen(false);
      fetchPending();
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
      toast.success('Work log rejected. Employee has been notified.');
      setIsRejectOpen(false);
      setIsDetailOpen(false);
      fetchPending();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject work log.');
    } finally {
      setActionLoading(false);
    }
  };

  // Table Columns
  const columns = [
    {
      header: 'Employee',
      accessor: 'employee_name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{row.employee_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
            {row.employee_code} • {row.department}
          </div>
        </div>
      )
    },
    {
      header: 'Work Date',
      accessor: 'work_date',
      width: '110px',
      render: (row) => (
        <span style={{ fontWeight: 600 }}>{row.work_date.split('T')[0]}</span>
      )
    },
    {
      header: 'Task Title',
      accessor: 'task_title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{row.task_title}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginTop: '2px' }}>
            {row.description.length > 70 ? `${row.description.substring(0, 70)}...` : row.description}
          </div>
        </div>
      )
    },
    {
      header: 'Project',
      accessor: 'project_name',
      render: (row) => <span>{row.project_name}</span>
    },
    {
      header: 'Hours',
      accessor: 'hours_worked',
      width: '80px',
      render: (row) => <strong>{row.hours_worked}h</strong>
    },
    {
      header: 'Submitted',
      accessor: 'submitted_at',
      width: '130px',
      render: (row) => (
        <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
          {row.submitted_at ? new Date(row.submitted_at).toLocaleDateString() : '—'}
        </span>
      )
    },
    {
      header: 'Actions',
      width: '200px',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.375rem' }}>
          <button
            onClick={() => {
              setSelectedLog(row);
              setIsDetailOpen(true);
            }}
            className="btn-icon"
            title="View complete details"
          >
            <Eye size={15} />
          </button>
          <button
            onClick={() => handleOpenApprove(row)}
            className="btn btn-success btn-sm"
            title="Approve work log"
          >
            <Check size={14} /> Approve
          </button>
          <button
            onClick={() => handleOpenReject(row)}
            className="btn btn-danger-outline btn-sm"
            title="Reject work log with reason"
          >
            <X size={14} /> Reject
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Pending Approvals</h1>
          <p className="page-header-subtitle">
            Review and make approval decisions on daily work logs submitted by assigned team members.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-pending" style={{ fontSize: '0.875rem', padding: '0.5rem 0.875rem' }}>
            {pendingLogs.length} Pending Actions
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        {/* Employee Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '180px' }}
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
        >
          <option value="">All Team Members</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.name} ({emp.employee_code})
            </option>
          ))}
        </select>

        {/* Project Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '180px' }}
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.project_name}
            </option>
          ))}
        </select>

        {/* Date From */}
        <input
          type="date"
          className="form-control"
          style={{ width: 'auto' }}
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          title="Date from"
        />

        {/* Date To */}
        <input
          type="date"
          className="form-control"
          style={{ width: 'auto' }}
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          title="Date to"
        />

        {(employeeFilter || projectFilter || dateFrom || dateTo) && (
          <button
            onClick={() => {
              setEmployeeFilter('');
              setProjectFilter('');
              setDateFrom('');
              setDateTo('');
            }}
            className="btn btn-secondary btn-sm"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={pendingLogs}
        loading={loading}
        emptyMessage="No pending work log approvals found matching criteria."
      />

      {/* Review Modal */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Review Work Log Submission"
        maxWidth="680px"
        footer={
          <>
            <button onClick={() => setIsDetailOpen(false)} className="btn btn-secondary">
              Close
            </button>
            <button
              onClick={() => {
                setIsDetailOpen(false);
                handleOpenReject(selectedLog);
              }}
              className="btn btn-danger-outline"
            >
              <X size={15} /> Reject...
            </button>
            <button
              onClick={() => {
                setIsDetailOpen(false);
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
                  SUBMISSION BY {selectedLog.employee_name?.toUpperCase()}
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
                  Remarks
                </h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>
                  {selectedLog.remarks}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve Modal */}
      <Modal
        isOpen={isApproveOpen}
        onClose={() => setIsApproveOpen(false)}
        title="Approve Work Log"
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
          Confirm approval for <strong>{selectedLog?.employee_name}</strong>'s task: "{selectedLog?.task_title}" ({selectedLog?.hours_worked}h)?
        </p>

        <div className="form-group">
          <label className="form-label">Approval Comments (Optional)</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. Excellent progress and clean documentation."
            value={approvalComments}
            onChange={(e) => setApprovalComments(e.target.value)}
          />
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Reject Work Log"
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
          <span>Please enter a mandatory rejection reason so the employee can fix and resubmit.</span>
        </div>

        <div className="form-group">
          <label className="form-label">
            Rejection Reason <span className="required">*</span>
          </label>
          <textarea
            rows="4"
            className="form-control"
            placeholder="Specify reason for rejection..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </div>
      </Modal>
    </div>
  );
};

export default Approvals;
