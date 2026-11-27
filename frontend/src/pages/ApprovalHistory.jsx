import React, { useState, useEffect } from 'react';
import { approvalService } from '../services/approvalService';
import { employeeService } from '../services/employeeService';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { History, Filter, Search, Calendar, UserCheck } from 'lucide-react';

export const ApprovalHistory = () => {
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [decisionFilter, setDecisionFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    employeeService.getEmployees().then((res) => {
      if (res.success) setEmployees(res.employees || []);
    });
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await approvalService.getApprovalHistory({
        decision: decisionFilter,
        employee_id: employeeFilter,
        date_from: dateFrom,
        date_to: dateTo
      });
      if (res.success) {
        setHistory(res.history || []);
      }
    } catch (err) {
      console.error('[ApprovalHistory] Error:', err);
      toast.error('Failed to load approval history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [decisionFilter, employeeFilter, dateFrom, dateTo]);

  const columns = [
    {
      header: 'Decision Date',
      accessor: 'decision_date',
      width: '140px',
      render: (row) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--neutral-600)' }}>
          {new Date(row.decision_date).toLocaleString()}
        </span>
      )
    },
    {
      header: 'Employee',
      accessor: 'employee_name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{row.employee_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
            {row.employee_code} • {row.employee_department}
          </div>
        </div>
      )
    },
    {
      header: 'Task & Project',
      accessor: 'task_title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.task_title}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
            {row.project_name} • {row.hours_worked}h • Date: {row.work_date.split('T')[0]}
          </div>
        </div>
      )
    },
    {
      header: 'Decided By',
      accessor: 'manager_name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.manager_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>{row.manager_code}</div>
        </div>
      )
    },
    {
      header: 'Decision',
      accessor: 'decision',
      width: '120px',
      render: (row) => <StatusBadge status={row.decision} />
    },
    {
      header: 'Comments / Reason',
      accessor: 'comments',
      render: (row) => (
        <div style={{ fontSize: '0.8125rem', color: row.decision === 'Rejected' ? 'var(--danger-text)' : 'var(--neutral-700)' }}>
          {row.comments || row.rejection_reason || '—'}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Approval Decision History</h1>
          <p className="page-header-subtitle">
            Immutable audit record of all managerial and administrative approval and rejection decisions.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-draft" style={{ fontSize: '0.875rem', padding: '0.5rem 0.875rem' }}>
            {history.length} Decision Records
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        {/* Decision Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '150px' }}
          value={decisionFilter}
          onChange={(e) => setDecisionFilter(e.target.value)}
        >
          <option value="">All Decisions</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        {/* Employee Filter */}
        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '180px' }}
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.name} ({emp.employee_code})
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

        {(decisionFilter || employeeFilter || dateFrom || dateTo) && (
          <button
            onClick={() => {
              setDecisionFilter('');
              setEmployeeFilter('');
              setDateFrom('');
              setDateTo('');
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
        data={history}
        loading={loading}
        emptyMessage="No historical approval or rejection records found."
      />
    </div>
  );
};

export default ApprovalHistory;
