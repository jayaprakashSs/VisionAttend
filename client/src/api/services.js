import api from './axios';

export const authAPI = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    register: (userData) => api.post('/auth/register', userData),
    refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
    getMe: () => api.get('/auth/me'),
    logout: () => api.post('/auth/logout'),
};

export const usersAPI = {
    getAll: (params) => api.get('/users', { params }),
    getOne: (id) => api.get(`/users/${id}`),
    create: (data) => api.post('/users', data),
    update: (id, data) => api.put(`/users/${id}`, data),
    delete: (id) => api.delete(`/users/${id}`),
    enrollFace: (id, formData) => api.post(`/users/${id}/enroll-face`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    }),
    getAttendanceSummary: (id) => api.get(`/users/${id}/attendance-summary`),
};

export const attendanceAPI = {
    getAll: (params) => api.get('/attendance', { params }),
    getToday: () => api.get('/attendance/today'),
    getMy: (params) => api.get('/attendance/my', { params }),
    getAnalytics: () => api.get('/attendance/analytics'),
    override: (id, data) => api.put(`/attendance/${id}/override`, data),
    startSession: (data) => api.post('/attendance/session/start', data),
    endSession: (data) => api.post('/attendance/session/end', data),
    recognize: (data) => api.post('/attendance/recognize', data),
};

export const departmentsAPI = {
    getAll: () => api.get('/departments'),
    create: (data) => api.post('/departments', data),
    update: (id, data) => api.put(`/departments/${id}`, data),
    delete: (id) => api.delete(`/departments/${id}`),
};

export const reportsAPI = {
    getAnalytics: (params) => api.get('/reports/analytics', { params }),
    exportReport: (params) => api.get('/reports/export', { params, responseType: 'blob' }),
    getAuditLogs: (params) => api.get('/reports/audit', { params }),
};
export const superAdminAPI = {
    createOrg: (data) => api.post('/superadmin/organizations', data),
    getOrgs: () => api.get('/superadmin/organizations'),
    createSite: (data) => api.post('/superadmin/sites', data),
    getSites: (orgId) => api.get(`/superadmin/sites/${orgId}`),
    createUser: (data) => api.post('/superadmin/users', data),
    regenerateApiKey: (orgId) => api.post(`/superadmin/organizations/${orgId}/apiKey`),
};
