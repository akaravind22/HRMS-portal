import React, { useState, useEffect } from 'react';
import { employeeService } from '../services/employeeService';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import {
  UserPlus,
  Search,
  Filter,
  Edit,
  UserX,
  UserCheck,
  Shield,
  Building,
  Key,
  Users
} from 'lucide-react';

export const Employees = () => {
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    employee_code: '',
    name: '',
    email: '',
    password: '',
    role: 'employee',
    department: 'Engineering',
    manager_id: ''
  });

  // Toggle status confirmation
  const [statusTarget, setStatusTarget] = useState(null);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await employeeService.getEmployees({
        role: roleFilter,
        department: deptFilter,
        status: statusFilter,
        search
      });
      if (res.success) {
        setEmployees(res.employees || []);
        // Extract manager candidates
        const mgrs = (res.employees || []).filter(
          (e) => e.role === 'manager' || e.role === 'hr_admin'
        );
        setManagers(mgrs);
      }
    } catch (err) {
      console.error('[Employees] Error:', err);
      toast.error('Failed to load employee list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [roleFilter, deptFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEmployees();
  };

  const handleOpenAdd = () => {
    setEditingEmployee(null);
    setFormData({
      employee_code: `EMP${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      email: '',
      password: 'password123',
      role: 'employee',
      department: 'Engineering',
      manager_id: managers.length > 0 ? managers[0].id : ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setEditingEmployee(emp);
    setFormData({
      employee_code: emp.employee_code,
      name: emp.name,
      email: emp.email,
      password: '', // leave empty to not change
      role: emp.role,
      department: emp.department,
      manager_id: emp.manager_id || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEmployee) {
        await employeeService.updateEmployee(editingEmployee.id, formData);
        toast.success(`Employee ${formData.name} updated successfully.`);
      } else {
        await employeeService.createEmployee(formData);
        toast.success(`Employee account created for ${formData.name}.`);
      }
      setIsModalOpen(false);
      fetchEmployees();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.account_status === 'active' ? 'inactive' : 'active';
    try {
      await employeeService.updateStatus(statusTarget.id, nextStatus);
      toast.success(`Employee account marked as ${nextStatus}.`);
      setStatusTarget(null);
      fetchEmployees();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update employee status.');
    }
  };

  const columns = [
    {
      header: 'Code',
      accessor: 'employee_code',
      width: '100px',
      render: (row) => <strong>{row.employee_code}</strong>
    },
    {
      header: 'Employee Details',
      accessor: 'name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--neutral-900)' }}>{row.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>{row.email}</div>
        </div>
      )
    },
    {
      header: 'Department',
      accessor: 'department',
      render: (row) => <span>{row.department}</span>
    },
    {
      header: 'Role',
      accessor: 'role',
      width: '120px',
      render: (row) => <StatusBadge status={row.role} />
    },
    {
      header: 'Reporting Manager',
      accessor: 'manager_name',
      render: (row) => (
        <span style={{ fontSize: '0.8125rem', color: 'var(--neutral-700)' }}>
          {row.manager_name || '—'}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'account_status',
      width: '100px',
      render: (row) => <StatusBadge status={row.account_status} />
    },
    {
      header: 'Actions',
      width: '150px',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.375rem' }}>
          <button
            onClick={() => handleOpenEdit(row)}
            className="btn-icon"
            title="Edit details"
          >
            <Edit size={15} />
          </button>
          <button
            onClick={() => setStatusTarget(row)}
            className="btn-icon"
            style={{ color: row.account_status === 'active' ? 'var(--danger)' : 'var(--success)' }}
            title={row.account_status === 'active' ? 'Deactivate account' : 'Activate account'}
          >
            {row.account_status === 'active' ? <UserX size={15} /> : <UserCheck size={15} />}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Employee Directory & Management</h1>
          <p className="page-header-subtitle">
            Manage employee profiles, assign team managers, configure access roles, and control account status.
          </p>
        </div>
        <div className="page-actions">
          <button onClick={handleOpenAdd} className="btn btn-primary">
            <UserPlus size={16} />
            <span>Add New Employee</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <form onSubmit={handleSearchSubmit} className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="form-control"
            placeholder="Search by name, email, or employee code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '150px' }}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">All Roles</option>
          <option value="employee">Employee</option>
          <option value="manager">Manager</option>
          <option value="hr_admin">HR Administrator</option>
        </select>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '160px' }}
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="">All Departments</option>
          <option value="Engineering">Engineering</option>
          <option value="Quality Assurance">Quality Assurance</option>
          <option value="Product Design">Product Design</option>
          <option value="Human Resources">Human Resources</option>
          <option value="Marketing">Marketing</option>
          <option value="Finance">Finance</option>
        </select>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: '140px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {(search || roleFilter || deptFilter || statusFilter) && (
          <button
            onClick={() => {
              setSearch('');
              setRoleFilter('');
              setDeptFilter('');
              setStatusFilter('');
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
        data={employees}
        loading={loading}
        emptyMessage="No employees found matching criteria."
      />

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? `Edit Employee: ${editingEmployee.name}` : 'Create New Employee Account'}
        maxWidth="640px"
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button onClick={handleSave} className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingEmployee ? 'Save Changes' : 'Create Account'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Employee Code <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. EMP005"
                value={formData.employee_code}
                onChange={(e) => setFormData({ ...formData, employee_code: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Full Name <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Robert Smith"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Email Address <span className="required">*</span>
              </label>
              <input
                type="email"
                className="form-control"
                placeholder="robert@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                {editingEmployee ? 'Change Password (Optional)' : 'Password'} <span className="required">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder={editingEmployee ? 'Leave empty to keep unchanged' : 'Min 6 characters'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required={!editingEmployee}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Role <span className="required">*</span>
              </label>
              <select
                className="form-control"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="hr_admin">HR Administrator</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Department <span className="required">*</span>
              </label>
              <select
                className="form-control"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              >
                <option value="Engineering">Engineering</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Product Design">Product Design</option>
                <option value="Human Resources">Human Resources</option>
                <option value="Marketing">Marketing</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Assigned Reporting Manager</label>
            <select
              className="form-control"
              value={formData.manager_id}
              onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
            >
              <option value="">None (Direct report to Executive)</option>
              {managers
                .filter((m) => !editingEmployee || m.id !== editingEmployee.id)
                .map((mgr) => (
                  <option key={mgr.id} value={mgr.id}>
                    {mgr.name} ({mgr.role === 'manager' ? 'Manager' : 'HR Admin'} - {mgr.department})
                  </option>
                ))}
            </select>
            <span className="form-help">
              Work logs submitted by this employee will route to this manager for review and approval.
            </span>
          </div>
        </form>
      </Modal>

      {/* Toggle Status Confirmation Modal */}
      <Modal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.account_status === 'active' ? 'Deactivate Employee Account' : 'Activate Employee Account'}
        maxWidth="440px"
        footer={
          <>
            <button onClick={() => setStatusTarget(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button
              onClick={handleToggleStatus}
              className={`btn ${statusTarget?.account_status === 'active' ? 'btn-danger' : 'btn-success'}`}
            >
              {statusTarget?.account_status === 'active' ? 'Deactivate Account' : 'Activate Account'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--neutral-700)' }}>
          Are you sure you want to {statusTarget?.account_status === 'active' ? 'deactivate' : 'activate'} the account for{' '}
          <strong>{statusTarget?.name}</strong>?
          {statusTarget?.account_status === 'active' &&
            ' Deactivated employees cannot log into the system or submit timesheets.'}
        </p>
      </Modal>
    </div>
  );
};

export default Employees;
