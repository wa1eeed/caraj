import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AssessmentBoard } from '@/components/assessment/AssessmentBoard';

interface Job { id: string; status: string; total_minor: string | number; trip_code?: string; vehicle_code?: string; make_text?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string; requested_by?: string }

export default async function AssessmentPortalPage() {
  let jobs: Job[] = [];
  let detail: (Job & { lines?: unknown[] }) | undefined;
  try {
    jobs = await apiGet<Job[]>('/assessment/jobs');
    if (jobs[0]) detail = await apiGet<Job & { lines?: unknown[] }>(`/assessment/jobs/${jobs[0].id}`);
  } catch {
    /* empty */
  }
  return (
    <>
      <Topbar section="مركز تقدير معتمد" page="مركبات اليوم" resolveHref={hrefFor} />
      <AssessmentBoard initialJobs={jobs} initialDetail={detail as never} />
    </>
  );
}
