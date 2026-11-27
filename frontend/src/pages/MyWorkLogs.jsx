import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { workLogService } from '../services/workLogService';
import { projectService } from '../services/commonServices';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import {
  PlusCircle,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Send,
  RefreshCw,
  AlertTriangle,
  Clock,
  History
} from 'lucide-react';

export const MyWorkLogs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { role, user } = useAuth();

  const isTeamView = location.pathname.includes('/manager/team-logs') || role === 'manager';
  const isHRView = location.pathname.includes('/hr/worklogs') || role === 'hr_admin';
  const isEmployeeView = !isTeamView && !isHRView;

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [projects, setProjects] = useState([]);

  // Detail Modal
  const [selectedLog, setSelectedLog] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Delete Confirmation Modal
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  // Load Projects for dropdown
  useEffect(() => {
    projectService.getProjects().then((res) => {
      if (res.success) setProjects(res.projects || []);
    });
  }, []);

  // Fetch Work Logs
  const fetchLogs = async (currentPage = 1) => {
    setLoading(true);
    try {
      const res = await workLogService.getWorkLogs({
        page: currentPage,
        limit: 10,
        approval_status: statusFilter,
        task_category: categoryFilter,
        project_id: projectFilter,
        date_from: dateFrom,
        date_to: dateTo,
        search
      });

      if (res.success) {
        setLogs(res.work_logs || []);
        setTotal(res.total || 0);
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
      }
    } catch (err) {
      console.error('[MyWorkLogs] Error:', err);
      toast.error('Failed to load work logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [statusFilter, categoryFilter, projectFilter, dateFrom, dateTo]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs(1);
  };

  // View Details
  const handleViewDetails = async (logId) => {
    try {
      const res = await workLogService.getWorkLogById(logId);
      if (res.success) {
        setSelectedLog(res.work_log);
        setIsDetailModalOpen(true);
      }
    } catch (err) {
      toast.error('Could not load work log details.');
    }
  };

  // Submit Draft
  const handleSubmitDraft = async (logId) => {
    try {
      await workLogService.submitWorkLog(logId);
      toast.success('Work log submitted for manager approval!');
      fetchLogs(page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit work log.');
    }
  };

  // Confirm Delete Draft
  const handleDeleteDraft = async () => {
    if (!deleteTargetId) return;
    try {
      await workLogService.deleteWorkLog(deleteTargetId);
      toast.success('Draft work log deleted.');
      setDeleteTargetId(null);
      fetchLogs(page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete draft.');
    }
  };

  // Table Columns Definition
  const baseColumns = [
    ...(isTeamView || isHRView
      ? [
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
          }
        ]
      : []),
    {
      header: 'Work Date',
      accessor: 'work_date',
      width: '110px',
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>
          {row.work_date.split('T')[0]}
        </span>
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
      header: 'Category',
      accessor: 'task_category',
      render: (row) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--neutral-600)' }}>
          {row.task_category}
        </span>
      )
    },
    {
      header: 'Hours',
      accessor: 'hours_worked',
      width: '80px',
      render: (row) => (
        <strong style={{ color: 'var(--neutral-900)' }}>{row.hours_worked}h</strong>
      )
    },
    {
      header: 'Work Status',
      accessor: 'work_status',
      width: '110px',
      render: (row) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--neutral-700)' }}>
          {row.work_status}
        </span>
      )
    },
    {
      header: 'Approval Status',
      accessor: 'approval_status',
      width: '130px',
      render: (row) => <StatusBadge status={row.approval_status} />
    },
    {
      header: 'Actions',
      width: '160px',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.375rem' }}>
          <button
            onClick={() => handleViewDetails(row.id)}
            className="btn-icon"
            title="View details"
          >
            <Eye size={15} />
          </button>

          {/* Draft Actions: Edit, Delete, Submit (Only for author) */}
          {row.approval_status === 'Draft' && row.employee_id === user?.id && (
            <>
              <button
                onClick={() => navigate(`/worklogs/edit/${row.id}`)}
                className="btn-icon"
                title="Edit draft"
              >
                <Edit size={15} />
              </button>
              <button
                onClick={() => setDeleteTargetId(row.id)}
                className="btn-icon"
                title="Delete draft"
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={15} />
              </button>
              <button
                onClick={() => handleSubmitDraft(row.id)}
                className="btn btn-primary btn-sm"
                title="Submit for approval"
              >
                <Send size={13} /> Submit
              </button>
            </>
          )}

          {/* Rejected Actions: Edit & Resubmit (Only for author) */}
          {row.approval_status === 'Rejected' && row.employee_id === user?.id && (
            <button
              onClick={() => navigate(`/worklogs/edit/${row.id}?resubmit=true`)}
              className="btn btn-secondary btn-sm"
              title="Edit and resubmit rejected log"
              style={{ color: 'var(--danger)' }}
            >
              <RefreshCw size={13} /> Resubmit
            </button>
          )}
        </div>
      )
    }
  ];

  const columns = baseColumns;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            {isTeamView ? 'Team Work Logs' : isHRView ? 'All Company Work Logs' : 'My Work Logs'}
          </h1>
          <p className="page-header-subtitle">
            {isTeamView
              ? 'View, filter, and track daily work log submissions across your assigned team members.'
              : isHRView
              ? 'Company-wide directory of all submitted and processed daily work logs.'
              : 'View, manage, edit drafts, and track approval status of your daily submissions.'}
          </p>
        </div>
        {isEmployeeView && (
          <div className="page-actions">
            <button
              onClick={() => navigate('/worklogs/new')}
              className="btn btn-primary"
            >
              <PlusCircle size={18} />
              <span>Create Work Log</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="form-control"
            placeholder="Search task title, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        {/* Status Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '140px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        {/* Project Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '160px' }}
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

        {/* Category Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '140px' }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="Development">Development</option>
          <option value="Testing">Testing</option>
          <option value="Bug Fixing">Bug Fixing</option>
          <option value="Meeting">Meeting</option>
          <option value="Documentation">Documentation</option>
          <option value="Research">Research</option>
          <option value="Other">Other</option>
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

        {/* Clear Filters */}
        {(statusFilter || categoryFilter || projectFilter || dateFrom || dateTo || search) && (
          <button
            onClick={() => {
              setStatusFilter('');
              setCategoryFilter('');
              setProjectFilter('');
              setDateFrom('');
              setDateTo('');
              setSearch('');
            }}
            className="btn btn-secondary btn-sm"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        currentPage={page}
        totalPages={totalPages}
        onPageChange={(newPage) => fetchLogs(newPage)}
        emptyMessage="No work logs found. Click 'Create Work Log' to add your daily activities."
      />

      {/* Work Log Details Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Work Log Details"
        maxWidth="680px"
        footer={
          <button onClick={() => setIsDetailModalOpen(false)} className="btn btn-secondary">
            Close
          </button>
        }
      >
        {selectedLog && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)', fontWeight: 600 }}>
                  LOG #{selectedLog.id}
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
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Work Status</span>
                <strong style={{ fontSize: '0.875rem' }}>{selectedLog.work_status}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Submitted At</span>
                <strong style={{ fontSize: '0.875rem' }}>
                  {selectedLog.submitted_at ? new Date(selectedLog.submitted_at).toLocaleString() : 'Not submitted (Draft)'}
                </strong>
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
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)', marginBottom: '0.375rem' }}>
                  Remarks
                </h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>
                  {selectedLog.remarks}
                </p>
              </div>
            )}

            {/* Rejection reason banner */}
            {selectedLog.rejection_reason && (
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--danger-bg)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger-text)', fontWeight: 700, fontSize: '0.875rem' }}>
                  <AlertTriangle size={16} /> Rejection Reason
                </div>
                <p style={{ color: 'var(--danger-text)', fontSize: '0.8125rem', marginTop: '0.375rem' }}>
                  {selectedLog.rejection_reason}
                </p>
              </div>
            )}

            {/* Approval History Audit Trail */}
            {selectedLog.approval_history && selectedLog.approval_history.length > 0 && (
              <div>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)', marginBottom: '0.5rem' }}>
                  Decision History
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedLog.approval_history.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        padding: '0.75rem',
                        backgroundColor: 'var(--neutral-50)',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.8125rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>{a.manager_name}</strong> ({a.decision})
                        </div>
                        <span style={{ color: 'var(--neutral-400)', fontSize: '0.75rem' }}>
                          {new Date(a.created_at).toLocaleString()}
                        </span>
                      </div>
                      {a.comments && (
                        <div style={{ color: 'var(--neutral-600)', marginTop: '0.25rem' }}>
                          Comments: "{a.comments}"
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        title="Delete Draft Work Log"
        maxWidth="440px"
        footer={
          <>
            <button onClick={() => setDeleteTargetId(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button onClick={handleDeleteDraft} className="btn btn-danger">
              Confirm Delete
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>
          Are you sure you want to permanently delete this draft work log? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
};

export default MyWorkLogs;
