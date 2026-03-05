import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import User from '../models/User.model.js';
import Department from '../models/Department.model.js';
import Attendance from '../models/Attendance.model.js';

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Department.deleteMany({});
        await Attendance.deleteMany({});
        console.log('🗑️  Cleared existing data');

        // Create departments
        const departments = await Department.insertMany([
            { name: 'Computer Science', code: 'CS', description: 'Computer Science & Engineering' },
            { name: 'Electronics', code: 'EC', description: 'Electronics & Communication' },
            { name: 'Mechanical', code: 'ME', description: 'Mechanical Engineering' },
            { name: 'Civil Engineering', code: 'CE', description: 'Civil Engineering' },
        ]);
        console.log(`📂 Created ${departments.length} departments`);

        const [cs, ec, me, ce] = departments;

        // Create users
        const users = await User.create([
            // Super Admin
            { name: 'Super Admin', email: 'superadmin@visionattend.com', password: 'Admin@2026', role: 'super_admin', department: cs._id, employeeId: 'SA001', phone: '+91-9000000001' },
            // Admin
            { name: 'Dr. Priya Sharma', email: 'priya@visionattend.com', password: 'Admin@2026', role: 'admin', department: cs._id, employeeId: 'ADM001', phone: '+91-9000000002' },
            // Teachers
            { name: 'Prof. Amit Joshi', email: 'amit.joshi@visionattend.com', password: 'Teacher@2026', role: 'teacher', department: cs._id, employeeId: 'TCH001', phone: '+91-9000000003', faceEnrolled: true },
            { name: 'Prof. Kavita Menon', email: 'kavita@visionattend.com', password: 'Teacher@2026', role: 'teacher', department: ec._id, employeeId: 'TCH002', phone: '+91-9000000004' },
            // Students - CS
            { name: 'Arjun Mehta', email: 'arjun@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021042', faceEnrolled: true },
            { name: 'Sneha Rajan', email: 'sneha@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021018', faceEnrolled: true },
            { name: 'Karan Patel', email: 'karan@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021033', faceEnrolled: false },
            { name: 'Ananya Singh', email: 'ananya@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021027', faceEnrolled: true },
            { name: 'Rohit Verma', email: 'rohit@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021055', faceEnrolled: true },
            { name: 'Meera Krishnan', email: 'meera@student.com', password: 'Student@2026', role: 'student', department: cs._id, rollNumber: 'CS2021061', faceEnrolled: true },
            // Students - EC
            { name: 'Divya Nair', email: 'divya@student.com', password: 'Student@2026', role: 'student', department: ec._id, rollNumber: 'EC2021009', faceEnrolled: true },
            { name: 'Vikram Das', email: 'vikram@student.com', password: 'Student@2026', role: 'student', department: ec._id, rollNumber: 'EC2021015', faceEnrolled: true },
            // Students - ME
            { name: 'Siddharth Roy', email: 'siddharth@student.com', password: 'Student@2026', role: 'student', department: me._id, rollNumber: 'ME2021008', faceEnrolled: false },
            { name: 'Prateek Gupta', email: 'prateek@student.com', password: 'Student@2026', role: 'student', department: me._id, rollNumber: 'ME2021022', faceEnrolled: true },
        ]);
        console.log(`👤 Created ${users.length} users`);

        // Create sample attendance records (last 30 days)
        const attendanceRecords = [];
        const studentUsers = users.filter(u => u.role === 'student');
        const statuses = ['present', 'present', 'present', 'present', 'late', 'absent']; // weighted

        for (let day = 30; day >= 0; day--) {
            const d = new Date();
            d.setDate(d.getDate() - day);
            if (d.getDay() === 0) continue; // Skip Sunday

            const dateStr = d.toISOString().split('T')[0];

            for (const student of studentUsers) {
                const status = statuses[Math.floor(Math.random() * statuses.length)];
                const checkIn = status !== 'absent'
                    ? `${8 + Math.floor(Math.random() * 2)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`
                    : null;

                attendanceRecords.push({
                    user: student._id,
                    date: dateStr,
                    checkIn,
                    status,
                    isLate: status === 'late',
                    lateMinutes: status === 'late' ? Math.floor(Math.random() * 30) + 5 : 0,
                    confidence: status !== 'absent' ? 85 + Math.floor(Math.random() * 15) : null,
                });
            }
        }

        await Attendance.insertMany(attendanceRecords, { ordered: false }).catch(() => { });
        console.log(`📊 Created ${attendanceRecords.length} attendance records`);

        console.log('\n✅ Seed completed successfully!');
        console.log('\n📋 Login credentials:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('Super Admin: superadmin@visionattend.com / Admin@2026');
        console.log('Admin:       priya@visionattend.com / Admin@2026');
        console.log('Teacher:     amit.joshi@visionattend.com / Teacher@2026');
        console.log('Student:     arjun@student.com / Student@2026');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error);
        process.exit(1);
    }
};

seed();
