import React, { useState, useEffect } from 'react';
import { projectService } from '../services/commonServices';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { PlusCircle, Layers, Edit, Clock, FileSpreadsheet } from 'lucide-react';

export const Projects = () => {
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    project_name: '',
    project_description: '',
    status: 'active'
  });

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await projectService.getProjects();
      if (res.success) {
        setProjects(res.projects || []);
      }
    } catch (err) {
      console.error('[Projects] Error:', err);
      toast.error('Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleOpenAdd = () => {
    setEditingProject(null);
    setFormData({
      project_name: '',
      project_description: '',
      status: 'active'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProject(p);
    setFormData({
      project_name: p.project_name,
      project_description: p.project_description || '',
      status: p.status
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.project_name.trim()) {
      toast.error('Project name is required.');
      return;
    }

    setSaving(true);
    try {
      if (editingProject) {
        await projectService.updateProject(editingProject.id, formData);
        toast.success(`Project "${formData.project_name}" updated.`);
      } else {
        await projectService.createProject(formData);
        toast.success(`Project "${formData.project_name}" created.`);
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Project Name',
      accessor: 'project_name',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--neutral-900)' }}>{row.project_name}</strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginTop: '2px' }}>
            {row.project_description || 'No description provided.'}
          </div>
        </div>
      )
    },
    {
      header: 'Work Logs Logged',
      accessor: 'total_work_logs',
      width: '150px',
      render: (row) => <span>{row.total_work_logs} entries</span>
    },
    {
      header: 'Total Hours',
      accessor: 'total_hours_logged',
      width: '130px',
      render: (row) => (
        <strong style={{ color: 'var(--primary)' }}>
          {parseFloat(row.total_hours_logged || 0).toFixed(1)} hrs
        </strong>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      width: '120px',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'Actions',
      width: '100px',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={() => handleOpenEdit(row)}
            className="btn-icon"
            title="Edit project"
          >
            <Edit size={15} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header-title">Projects Management</h1>
          <p className="page-header-subtitle">
            Configure enterprise client projects, track cumulative logged hours, and manage project statuses.
          </p>
        </div>
        <div className="page-actions">
          <button onClick={handleOpenAdd} className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Create New Project</span>
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={projects}
        loading={loading}
        emptyMessage="No projects created yet. Click 'Create New Project' above."
      />

      {/* Add / Edit Project Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProject ? `Edit Project: ${editingProject.project_name}` : 'Create New Project'}
        maxWidth="500px"
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button onClick={handleSave} className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">
              Project Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. NextGen Mobile Banking"
              value={formData.project_name}
              onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Project Description</label>
            <textarea
              rows="3"
              className="form-control"
              placeholder="Scope, objectives, and deliverables..."
              value={formData.project_description}
              onChange={(e) => setFormData({ ...formData, project_description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Projects;
