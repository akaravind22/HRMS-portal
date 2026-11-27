import api from './api';

export const projectService = {
  getProjects: async (params = {}) => {
    const response = await api.get('/projects', { params });
    return response.data;
  },

  createProject: async (data) => {
    const response = await api.post('/projects', data);
    return response.data;
  },

  updateProject: async (id, data) => {
    const response = await api.put(`/projects/${id}`, data);
    return response.data;
  }
};

export const reportService = {
  getWorkLogReports: async (params = {}) => {
    const response = await api.get('/reports/worklogs', { params });
    return response.data;
  },

  getEmployeeReport: async (params = {}) => {
    const response = await api.get('/reports/employee', { params });
    return response.data;
  },

  getSummaryReport: async () => {
    const response = await api.get('/reports/summary');
    return response.data;
  },

  exportCSVUrl: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const token = localStorage.getItem('token');
    return `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reports/export?${query}`;
  }
};

export const dashboardService = {
  getEmployeeDashboard: async () => {
    const response = await api.get('/dashboard/employee');
    return response.data;
  },

  getManagerDashboard: async () => {
    const response = await api.get('/dashboard/manager');
    return response.data;
  },

  getHRDashboard: async () => {
    const response = await api.get('/dashboard/hr');
    return response.data;
  }
};

export const notificationService = {
  getNotifications: async () => {
    const response = await api.get('/notifications');
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  }
};
