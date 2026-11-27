import React, { useState, useEffect } from 'react';
import { reportService, projectService } from '../services/commonServices';
import { employeeService } from '../services/employeeService';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Loading from '../components/Loading';
import {
  BarChart3,
  Download,
  Calendar,
  Filter,
  Users,
  Briefcase,
  PieChart,
  CheckCircle2,
  Clock
} from 'lucide-react';

export const Reports = () => {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'worklogs' | 'employees'
  const [loading, setLoading] = useState(true);

  // Filter States
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [department, setDepartment] = useState('');
  const [projectId, setProjectId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Data States
  const [summaryData, setSummaryData] = useState(null);
  const [workLogs, setWorkLogs] = useState([]);
  const [totalHours, setTotalHours] = useState('0.0');
  const [approvedHours, setApprovedHours] = useState('0.0');
  const [employeeReports, setEmployeeReports] = useState([]);

  // Option lists
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    projectService.getProjects().then((res) => {
      if (res.success) setProjects(res.projects || []);
    });
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      if (activeTab === 'summary') {
        const res = await reportService.getSummaryReport();
        if (res.success) setSummaryData(res.summary);
      } else if (activeTab === 'worklogs') {
        const res = await reportService.getWorkLogReports({
          date_from: dateFrom,
          date_to: dateTo,
          department,
          project_id: projectId,
          approval_status: statusFilter
        });
        if (res.success) {
          setWorkLogs(res.reports || []);
          setTotalHours(res.total_hours || '0.0');
          setApprovedHours(res.approved_hours || '0.0');
        }
      } else if (activeTab === 'employees') {
        const res = await reportService.getEmployeeReport({
          date_from: dateFrom,
          date_to: dateTo,
          department
        });
        if (res.success) setEmployeeReports(res.employees || []);
      }
    } catch (err) {
      console.error('[Reports] Error:', err);
      toast.error('Failed to load report analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [activeTab, dateFrom, dateTo, department, projectId, statusFilter]);

  // CSV Export Download
  const handleExportCSV = () => {
    const url = reportService.exportCSVUrl({
      date_from: dateFrom,
      date_to: dateTo,
      department,
      project_id: projectId,
      approval_status: statusFilter
    });

    const token = localStorage.getItem('token');
    // Trigger download via fetch to include authorization header
    fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to download CSV');
        return res.blob();
      })
      .then((blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `hrms_work_logs_report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success('Work log report exported as CSV successfully!');
      })
      .catch((err) => {
        toast.error('Failed to export CSV: ' + err.message);
      });
  };

  // Columns for Work Log Report
  const logColumns = [
    {
      header: 'Date',
      accessor: 'work_date',
      width: '110px',
      render: (r) => <strong>{r.work_date.split('T')[0]}</strong>
    },
    {
      header: 'Employee',
      accessor: 'employee_name',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.employee_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
            {r.employee_code} • {r.department}
          </div>
        </div>
      )
    },
    {
      header: 'Task Title & Category',
      accessor: 'task_title',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.task_title}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>{r.task_category}</div>
        </div>
      )
    },
    {
      header: 'Project',
      accessor: 'project_name',
      render: (r) => <span>{r.project_name}</span>
    },
    {
      header: 'Hours',
      accessor: 'hours_worked',
      width: '90px',
      render: (r) => <strong>{r.hours_worked}h</strong>
    },
    {
      header: 'Work Status',
      accessor: 'work_status',
      width: '120px',
      render: (r) => <span>{r.work_status}</span>
    },
    {
      header: 'Approval Status',
      accessor: 'approval_status',
      width: '130px',
      render: (r) => <StatusBadge status={r.approval_status} />
    }
  ];

  // Columns for Employee Report
  const empColumns = [
    {
      header: 'Employee Code',
      accessor: 'employee_code',
      width: '120px',
      render: (r) => <strong>{r.employee_code}</strong>
    },
    {
      header: 'Name',
      accessor: 'name',
      render: (r) => <strong style={{ color: 'var(--neutral-900)' }}>{r.name}</strong>
    },
    {
      header: 'Department',
      accessor: 'department',
      render: (r) => <span>{r.department}</span>
    },
    {
      header: 'Reporting Manager',
      accessor: 'manager_name',
      render: (r) => <span>{r.manager_name || '—'}</span>
    },
    {
      header: 'Total Entries',
      accessor: 'total_logs',
      width: '110px',
      render: (r) => <span>{r.total_logs} logs</span>
    },
    {
      header: 'Total Hours',
      accessor: 'total_hours',
      width: '110px',
      render: (r) => <strong style={{ color: 'var(--primary)' }}>{parseFloat(r.total_hours).toFixed(1)}h</strong>
    },
    {
      header: 'Approved Hours',
      accessor: 'approved_hours',
      width: '130px',
      render: (r) => (
        <span style={{ color: 'var(--success-text)', fontWeight: 600 }}>
          {parseFloat(r.approved_hours).toFixed(1)}h
        </span>
      )
    },
    {
      header: 'Pending Hours',
      accessor: 'pending_hours',
      width: '120px',
      render: (r) => (
        <span style={{ color: 'var(--warning-text)', fontWeight: 600 }}>
          {parseFloat(r.pending_hours).toFixed(1)}h
        </span>
      )
    }
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Enterprise Work Analytics & Reports</h1>
          <p className="page-header-subtitle">
            Comprehensive business intelligence on working hours, project allocations, and approval distributions.
          </p>
        </div>
        <div className="page-actions">
          <button onClick={handleExportCSV} className="btn btn-secondary">
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid var(--border-light)',
          marginBottom: '1.5rem'
        }}
      >
        <button
          onClick={() => setActiveTab('summary')}
          style={{
            padding: '0.75rem 1.25rem',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'summary' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'summary' ? 'var(--primary)' : 'var(--neutral-600)',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <BarChart3 size={16} /> Summary Analytics & Charts
        </button>
        <button
          onClick={() => setActiveTab('worklogs')}
          style={{
            padding: '0.75rem 1.25rem',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'worklogs' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'worklogs' ? 'var(--primary)' : 'var(--neutral-600)',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Calendar size={16} /> Daily / Weekly Work Log Report
        </button>
        <button
          onClick={() => setActiveTab('employees')}
          style={{
            padding: '0.75rem 1.25rem',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'employees' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'employees' ? 'var(--primary)' : 'var(--neutral-600)',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Users size={16} /> Employee-wise Hours Report
        </button>
      </div>

      {/* Filter Bar (for worklogs and employees tabs) */}
      {activeTab !== 'summary' && (
        <div className="filter-bar">
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="Date from"
          />
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="Date to"
          />

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: '160px' }}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Quality Assurance">Quality Assurance</option>
            <option value="Product Design">Product Design</option>
            <option value="Human Resources">Human Resources</option>
          </select>

          {activeTab === 'worklogs' && (
            <>
              <select
                className="form-control"
                style={{ width: 'auto', minWidth: '160px' }}
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.project_name}
                  </option>
                ))}
              </select>

              <select
                className="form-control"
                style={{ width: 'auto', minWidth: '140px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="Approved">Approved</option>
                <option value="Pending">Pending</option>
                <option value="Draft">Draft</option>
                <option value="Rejected">Rejected</option>
              </select>
            </>
          )}

          {(dateFrom || dateTo || department || projectId || statusFilter) && (
            <button
              onClick={() => {
                setDateFrom('');
                setDateTo('');
                setDepartment('');
                setProjectId('');
                setStatusFilter('');
              }}
              className="btn btn-secondary btn-sm"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {/* TAB 1: Summary Analytics & Charts */}
      {activeTab === 'summary' && (
        <div>
          {loading ? (
            <Loading text="Compiling analytics..." />
          ) : (
            <>
              {/* Top Row: Project Hours & Task Category Distribution */}
              <div className="grid-two-col" style={{ marginBottom: '1.5rem' }}>
                {/* Project-wise Working Hours */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Briefcase size={18} color="var(--primary)" />
                      Project-wise Working Hours
                    </h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {summaryData?.project_hours?.map((proj) => {
                      const maxHours = Math.max(
                        ...summaryData.project_hours.map((p) => parseFloat(p.total_hours || 0)),
                        1
                      );
                      const pct = Math.round((parseFloat(proj.total_hours || 0) / maxHours) * 100);

                      return (
                        <div key={proj.id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            <strong style={{ color: 'var(--neutral-900)' }}>{proj.project_name}</strong>
                            <span style={{ color: 'var(--neutral-600)', fontWeight: 600 }}>
                              {parseFloat(proj.total_hours).toFixed(1)} hrs ({proj.log_count} logs)
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '8px', background: 'var(--neutral-100)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div
                              style={{
                                height: '100%',
                                width: `${pct}%`,
                                background: 'linear-gradient(90deg, var(--primary) 0%, #818cf8 100%)',
                                borderRadius: '4px'
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Approval Status Distribution */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">
                      <PieChart size={18} color="var(--primary)" />
                      Approval Status Distribution
                    </h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {summaryData?.approval_status?.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '0.875rem 1rem',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--neutral-50)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <StatusBadge status={item.approval_status} />
                          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                            {item.count} submissions
                          </span>
                        </div>
                        <strong style={{ color: 'var(--neutral-800)', fontSize: '0.9375rem' }}>
                          {parseFloat(item.total_hours).toFixed(1)} hours
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Task Category Distribution */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <BarChart3 size={18} color="var(--primary)" />
                    Task Category Distribution
                  </h3>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem'
                  }}
                >
                  {summaryData?.category_distribution?.map((cat, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '1.25rem',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--neutral-500)' }}>
                        {cat.task_category}
                      </span>
                      <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--neutral-900)', margin: '0.25rem 0' }}>
                        {parseFloat(cat.total_hours).toFixed(1)} hrs
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                        {cat.log_count} tasks logged
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Work Log Report */}
      {activeTab === 'worklogs' && (
        <div>
          {/* Summary Banner */}
          <div
            style={{
              display: 'flex',
              gap: '1.5rem',
              padding: '1rem 1.5rem',
              backgroundColor: 'var(--primary-light)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: '1.25rem',
              alignItems: 'center',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', fontWeight: 600 }}>TOTAL ENTRIES</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)' }}>{workLogs.length}</div>
            </div>
            <div style={{ width: '1px', height: '30px', backgroundColor: 'var(--neutral-300)' }} />
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', fontWeight: 600 }}>TOTAL HOURS</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--neutral-900)' }}>{totalHours} hrs</div>
            </div>
            <div style={{ width: '1px', height: '30px', backgroundColor: 'var(--neutral-300)' }} />
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', fontWeight: 600 }}>APPROVED HOURS</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success-text)' }}>{approvedHours} hrs</div>
            </div>
          </div>

          <DataTable
            columns={logColumns}
            data={workLogs}
            loading={loading}
            emptyMessage="No work logs found for selected report criteria."
          />
        </div>
      )}

      {/* TAB 3: Employee-wise Report */}
      {activeTab === 'employees' && (
        <DataTable
          columns={empColumns}
          data={employeeReports}
          loading={loading}
          emptyMessage="No employee records found matching report criteria."
        />
      )}
    </div>
  );
};

export default Reports;
