import api from './api';

export const approvalService = {
  getPendingApprovals: async (params = {}) => {
    const response = await api.get('/approvals/pending', { params });
    return response.data;
  },

  approveWorkLog: async (id, comments = '') => {
    const response = await api.post(`/approvals/${id}/approve`, { comments });
    return response.data;
  },

  rejectWorkLog: async (id, rejection_reason) => {
    const response = await api.post(`/approvals/${id}/reject`, { rejection_reason });
    return response.data;
  },

  getApprovalHistory: async (params = {}) => {
    const response = await api.get('/approvals/history', { params });
    return response.data;
  }
};
