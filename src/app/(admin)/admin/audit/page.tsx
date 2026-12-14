import { adminResolveReportAction } from "@/features/admin/actions";
import { getAdminReportsAndAuditLogs } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function AdminAuditPage() {
  await requireAdminUser("/admin/audit");
  const { reports, auditLogs } = await getAdminReportsAndAuditLogs();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Laporan Penyalahgunaan & Audit Log
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Tangani laporan dari pengguna dan pantau seluruh catatan aksi sensitif admin secara transparan.
        </p>
      </div>

      <section aria-labelledby="admin-reports-heading" className="space-y-3">
        <h2
          id="admin-reports-heading"
          className="text-base font-bold text-neutral-900"
        >
          Laporan Pengguna ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Belum ada laporan penyalahgunaan yang masuk.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <article
                key={rep.id}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-800">
                        {rep.targetType}
                      </span>
                      <span className="text-xs font-semibold text-amber-800">
                        {rep.status}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {formatDateTime(rep.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {rep.reason}
                    </p>
                    {rep.details ? (
                      <p className="text-xs text-neutral-600">{rep.details}</p>
                    ) : null}
                  </div>

                  {rep.status === "open" || rep.status === "investigating" ? (
                    <div className="flex flex-wrap gap-2">
                      <form action={adminResolveReportAction}>
                        <input type="hidden" name="reportId" value={rep.id} />
                        <input type="hidden" name="nextStatus" value="resolved" />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700"
                        >
                          Selesaikan
                        </button>
                      </form>
                      <form action={adminResolveReportAction}>
                        <input type="hidden" name="reportId" value={rep.id} />
                        <input type="hidden" name="nextStatus" value="dismissed" />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                        >
                          Abaikan
                        </button>
                      </form>
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="admin-audit-heading" className="space-y-3">
        <h2
          id="admin-audit-heading"
          className="text-base font-bold text-neutral-900"
        >
          Riwayat Audit Log ({auditLogs.length})
        </h2>

        {auditLogs.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Belum ada catatan aktivitas admin.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-700">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Aksi</th>
                  <th className="px-4 py-3">Entitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-xs text-neutral-700">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-500">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {log.actorEmail ?? "Sistem"}
                    </td>
                    <td className="px-4 py-3 font-mono text-brand-800">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {log.entityType}
                      {log.entityId ? ` (${log.entityId.slice(0, 8)}...)` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
