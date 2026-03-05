export const ROLES = {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    TEACHER: 'teacher',
    STUDENT: 'student',
};

export const PERMISSIONS = {
    super_admin: ['dashboard', 'live', 'history', 'users', 'enroll', 'reports', 'settings', 'audit', 'superadmin'],
    admin: ['dashboard', 'live', 'history', 'users', 'enroll', 'reports', 'audit'],
    teacher: ['dashboard', 'live', 'history', 'reports'],
    student: ['dashboard', 'my_attendance'],
};

export const ROLE_LABELS = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    teacher: 'Teacher',
    student: 'Student',
};
