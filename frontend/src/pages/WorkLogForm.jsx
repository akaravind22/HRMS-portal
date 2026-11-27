import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { workLogService } from '../services/workLogService';
import { projectService } from '../services/commonServices';
import { useToast } from '../context/ToastContext';
import {
  FileText,
  Save,
  Send,
  ArrowLeft,
  Calendar,
  Briefcase,
  Clock,
  AlertCircle
} from 'lucide-react';
import Loading from '../components/Loading';

export const WorkLogForm = () => {
  const { id } = useParams(); // If present, edit mode
  const [searchParams] = useSearchParams();
  const isResubmit = searchParams.get('resubmit') === 'true';

  const navigate = useNavigate();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    project_id: '',
    work_date: new Date().toISOString().split('T')[0],
    task_title: '',
    task_category: 'Development',
    description: '',
    hours_worked: '',
    work_status: 'Completed',
    remarks: ''
  });

  const [originalLog, setOriginalLog] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projRes = await projectService.getProjects({ status: 'active' });
        if (projRes.success) {
          setProjects(projRes.projects || []);
          if (!id && projRes.projects.length > 0) {
            setFormData((prev) => ({ ...prev, project_id: projRes.projects[0].id }));
          }
        }

        if (id) {
          const logRes = await workLogService.getWorkLogById(id);
          if (logRes.success && logRes.work_log) {
            const l = logRes.work_log;
            setOriginalLog(l);
            setFormData({
              project_id: l.project_id,
              work_date: l.work_date.split('T')[0],
              task_title: l.task_title,
              task_category: l.task_category,
              description: l.description,
              hours_worked: l.hours_worked,
              work_status: l.work_status,
              remarks: l.remarks || ''
            });
          }
        }
      } catch (err) {
        console.error('[WorkLogForm] Fetch error:', err);
        toast.error('Failed to load form details.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const validate = () => {
    const errs = {};
    if (!formData.project_id) errs.project_id = 'Please select a project.';
    if (!formData.work_date) errs.work_date = 'Work date is required.';
    if (!formData.task_title.trim()) errs.task_title = 'Task title is required.';
    if (!formData.description.trim()) errs.description = 'Work description is required.';

    const hrs = parseFloat(formData.hours_worked);
    if (isNaN(hrs) || hrs <= 0) {
      errs.hours_worked = 'Working hours must be greater than 0.';
    } else if (hrs > 24) {
      errs.hours_worked = 'Working hours cannot exceed 24 hours per entry.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (submitNow) => {
    if (!validate()) {
      toast.error('Please fix validation errors before saving.');
      return;
    }

    setSubmitting(true);
    try {
      if (id) {
        if (isResubmit) {
          await workLogService.resubmitWorkLog(id, {
            ...formData,
            submit_now: true
          });
          toast.success('Work log resubmitted for manager approval!');
        } else {
          await workLogService.updateWorkLog(id, {
            ...formData,
            submit_now: submitNow
          });
          toast.success(submitNow ? 'Work log submitted for approval!' : 'Draft updated successfully.');
        }
      } else {
        await workLogService.createWorkLog({
          ...formData,
          submit_now: submitNow
        });
        toast.success(submitNow ? 'Daily work log submitted for approval!' : 'Saved as draft.');
      }

      navigate('/worklogs');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save work log.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading text="Loading work log form..." />;
  }

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <button
            onClick={() => navigate('/worklogs')}
            className="btn btn-secondary btn-sm"
            style={{ marginBottom: '0.75rem' }}
          >
            <ArrowLeft size={16} /> Back to My Work Logs
          </button>
          <h1 className="page-header-title">
            {id ? (isResubmit ? 'Resubmit Work Log' : 'Edit Work Log') : 'Add Daily Work Log'}
          </h1>
          <p className="page-header-subtitle">
            Record your daily tasks, hours worked, and achievements for manager review.
          </p>
        </div>
      </div>

      {/* Show rejection reason banner if resubmitting */}
      {originalLog?.rejection_reason && (
        <div
          style={{
            padding: '1rem 1.25rem',
            backgroundColor: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem'
          }}
        >
          <AlertCircle size={20} color="var(--danger)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <strong style={{ color: 'var(--danger-text)', fontSize: '0.875rem' }}>
              Previous Manager Rejection Reason:
            </strong>
            <p style={{ color: 'var(--danger-text)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
              "{originalLog.rejection_reason}"
            </p>
            <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block', marginTop: '4px' }}>
              Please revise your task description and hours according to feedback before submitting.
            </span>
          </div>
        </div>
      )}

      {/* Form Card */}
      <div className="card">
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="form-row">
            {/* Work Date */}
            <div className="form-group">
              <label className="form-label">
                Work Date <span className="required">*</span>
              </label>
              <input
                type="date"
                className={`form-control ${errors.work_date ? 'error' : ''}`}
                value={formData.work_date}
                onChange={(e) => setFormData({ ...formData, work_date: e.target.value })}
                required
              />
              {errors.work_date && <div className="form-error-msg">{errors.work_date}</div>}
            </div>

            {/* Project Selection */}
            <div className="form-group">
              <label className="form-label">
                Project Name <span className="required">*</span>
              </label>
              <select
                className={`form-control ${errors.project_id ? 'error' : ''}`}
                value={formData.project_id}
                onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                required
              >
                <option value="">Select a project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.project_name}
                  </option>
                ))}
              </select>
              {errors.project_id && <div className="form-error-msg">{errors.project_id}</div>}
            </div>
          </div>

          <div className="form-row">
            {/* Task Category */}
            <div className="form-group">
              <label className="form-label">
                Task Category <span className="required">*</span>
              </label>
              <select
                className="form-control"
                value={formData.task_category}
                onChange={(e) => setFormData({ ...formData, task_category: e.target.value })}
              >
                <option value="Development">Development</option>
                <option value="Testing">Testing</option>
                <option value="Bug Fixing">Bug Fixing</option>
                <option value="Meeting">Meeting</option>
                <option value="Documentation">Documentation</option>
                <option value="Research">Research</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Work Status */}
            <div className="form-group">
              <label className="form-label">
                Work Status <span className="required">*</span>
              </label>
              <select
                className="form-control"
                value={formData.work_status}
                onChange={(e) => setFormData({ ...formData, work_status: e.target.value })}
              >
                <option value="Completed">Completed</option>
                <option value="In Progress">In Progress</option>
                <option value="Not Started">Not Started</option>
              </select>
            </div>

            {/* Hours Worked */}
            <div className="form-group">
              <label className="form-label">
                Hours Worked <span className="required">*</span>
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="24"
                placeholder="e.g. 7.5"
                className={`form-control ${errors.hours_worked ? 'error' : ''}`}
                value={formData.hours_worked}
                onChange={(e) => setFormData({ ...formData, hours_worked: e.target.value })}
                required
              />
              {errors.hours_worked && <div className="form-error-msg">{errors.hours_worked}</div>}
            </div>
          </div>

          {/* Task Title */}
          <div className="form-group">
            <label className="form-label">
              Task Title <span className="required">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Implemented user authentication and JWT session validation"
              className={`form-control ${errors.task_title ? 'error' : ''}`}
              value={formData.task_title}
              onChange={(e) => setFormData({ ...formData, task_title: e.target.value })}
              required
            />
            {errors.task_title && <div className="form-error-msg">{errors.task_title}</div>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">
              Work Description <span className="required">*</span>
            </label>
            <textarea
              rows="4"
              placeholder="Detailed description of technical activities, modules touched, tests run, or meetings attended..."
              className={`form-control ${errors.description ? 'error' : ''}`}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
            />
            {errors.description && <div className="form-error-msg">{errors.description}</div>}
          </div>

          {/* Optional Remarks */}
          <div className="form-group">
            <label className="form-label">Optional Remarks / Blockers</label>
            <input
              type="text"
              placeholder="e.g. Waiting on PR review or staging environment deploy"
              className="form-control"
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
            />
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '1rem',
              marginTop: '2rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-light)'
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/worklogs')}
              disabled={submitting}
            >
              Cancel
            </button>

            {/* Save as Draft (Only available when not resubmitting) */}
            {!isResubmit && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleSubmit(false)}
                disabled={submitting}
              >
                <Save size={16} /> Save as Draft
              </button>
            )}

            {/* Submit for Approval */}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleSubmit(true)}
              disabled={submitting}
            >
              <Send size={16} /> {isResubmit ? 'Resubmit for Approval' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WorkLogForm;
