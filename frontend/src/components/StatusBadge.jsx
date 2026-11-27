import React from 'react';
import { Clock, CheckCircle2, XCircle, FileText } from 'lucide-react';

export const StatusBadge = ({ status }) => {
  if (!status) return null;

  const normalized = status.toLowerCase();

  switch (normalized) {
    case 'draft':
      return (
        <span className="badge badge-draft">
          <FileText size={12} />
          Draft
        </span>
      );
    case 'pending':
      return (
        <span className="badge badge-pending">
          <Clock size={12} />
          Pending
        </span>
      );
    case 'approved':
      return (
        <span className="badge badge-approved">
          <CheckCircle2 size={12} />
          Approved
        </span>
      );
    case 'rejected':
      return (
        <span className="badge badge-rejected">
          <XCircle size={12} />
          Rejected
        </span>
      );
    case 'active':
      return <span className="badge badge-active">Active</span>;
    case 'inactive':
      return <span className="badge badge-inactive">Inactive</span>;
    case 'hr_admin':
      return <span className="badge badge-role-hr">HR Admin</span>;
    case 'manager':
      return <span className="badge badge-role-manager">Manager</span>;
    case 'employee':
      return <span className="badge badge-role-employee">Employee</span>;
    default:
      return <span className="badge badge-draft">{status}</span>;
  }
};

export default StatusBadge;
