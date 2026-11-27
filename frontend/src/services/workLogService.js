import api from './api';

export const workLogService = {
  getWorkLogs: async (params = {}) => {
    const response = await api.get('/worklogs', { params });
    return response.data;
  },

  getWorkLogById: async (id) => {
    const response = await api.get(`/worklogs/${id}`);
    return response.data;
  },

  createWorkLog: async (data) => {
    const response = await api.post('/worklogs', data);
    return response.data;
  },

  updateWorkLog: async (id, data) => {
    const response = await api.put(`/worklogs/${id}`, data);
    return response.data;
  },

  deleteWorkLog: async (id) => {
    const response = await api.delete(`/worklogs/${id}`);
    return response.data;
  },

  submitWorkLog: async (id) => {
    const response = await api.post(`/worklogs/${id}/submit`);
    return response.data;
  },

  resubmitWorkLog: async (id, data) => {
    const response = await api.post(`/worklogs/${id}/resubmit`, data);
    return response.data;
  }
};
