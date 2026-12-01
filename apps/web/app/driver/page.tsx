import { apiGet } from '@/lib/api';
import { DriverTasksList, type Task } from '@/components/driver/DriverTasksList';

export default async function DriverTasksPage() {
  let tasks: Task[] = [];
  try {
    tasks = await apiGet<Task[]>('/driver/tasks');
  } catch {
    tasks = [];
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#0B1620', minHeight: '100vh', color: '#FFFFFF' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <DriverTasksList tasks={tasks} />
      </div>
    </div>
  );
}
