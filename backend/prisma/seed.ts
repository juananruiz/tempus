// Database Seed Script
// Creates initial users for testing
// Reference: quickstart.md

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...\n');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@tempus.com' },
    update: {},
    create: {
      email: 'admin@tempus.com',
      password_hash: adminPassword,
      first_name: 'System',
      last_name: 'Administrator',
      role: 'ADMIN',
      employee_id: 'EMP-0001',
      department: 'IT',
      hire_date: new Date('2024-01-01'),
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // Create supervisor user
  const supervisorPassword = await bcrypt.hash('Super123!', 10);
  const supervisor = await prisma.user.upsert({
    where: { email: 'supervisor@tempus.com' },
    update: {},
    create: {
      email: 'supervisor@tempus.com',
      password_hash: supervisorPassword,
      first_name: 'Maria',
      last_name: 'Garcia',
      role: 'SUPERVISOR',
      employee_id: 'EMP-0002',
      department: 'Operations',
      hire_date: new Date('2024-01-15'),
    },
  });
  console.log('✅ Created supervisor user:', supervisor.email);

  // Create employee user
  const employeePassword = await bcrypt.hash('Employee123!', 10);
  const employee = await prisma.user.upsert({
    where: { email: 'employee@tempus.com' },
    update: {},
    create: {
      email: 'employee@tempus.com',
      password_hash: employeePassword,
      first_name: 'Juan',
      last_name: 'Perez',
      role: 'EMPLOYEE',
      employee_id: 'EMP-0003',
      department: 'Operations',
      hire_date: new Date('2024-02-01'),
    },
  });
  console.log('✅ Created employee user:', employee.email);

  // Create supervisor relation
  await prisma.supervisorRelation.upsert({
    where: { 
      supervisor_id_employee_id_effective_from: {
        supervisor_id: supervisor.id,
        employee_id: employee.id,
        effective_from: new Date('2024-02-01'),
      }
    },
    update: {},
    create: {
      supervisor_id: supervisor.id,
      employee_id: employee.id,
      effective_from: new Date('2024-02-01'),
    },
  });
  console.log('✅ Created supervisor relation');

  // Create sample time entry
  const today = new Date();
  today.setHours(9, 0, 0, 0);

  await prisma.timeEntry.create({
    data: {
      user_id: employee.id,
      entry_type: 'CLOCK_IN',
      timestamp: today,
      ip_address: '192.168.1.100',
      status: 'AUTO_APPROVED',
    },
  });
  console.log('✅ Created sample time entry');

  // Create work schedule
  await prisma.workSchedule.create({
    data: {
      name: 'Standard Schedule',
      days_of_week: [1, 2, 3, 4, 5], // Monday to Friday
      start_time: '09:00',
      end_time: '17:00',
      break_duration: 60, // 1 hour lunch
      is_default: true,
    },
  });
  console.log('✅ Created default work schedule');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📝 Test credentials:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Admin:      admin@tempus.com      / Admin123!');
  console.log('Supervisor: supervisor@tempus.com / Super123!');
  console.log('Employee:   employee@tempus.com   / Employee123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
