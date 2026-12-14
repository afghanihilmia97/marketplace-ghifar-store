import { adminUpdateUserAction } from "@/features/admin/actions";
import { getAdminUsers } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

type AdminUsersPageProps = {
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const params = await searchParams;
  const currentAdmin = await requireAdminUser("/admin/pengguna");
  const users = await getAdminUsers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Manajemen Pengguna ({users.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Atur hak akses role pengguna dan status aktif akun. Setiap perubahan tercatat di Audit Log.
        </p>
      </div>

      {params.saved ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800"
        >
          {params.saved}
        </div>
      ) : null}

      {params.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {params.error}
        </div>
      ) : null}

      <div className="space-y-3">
        {users.map((u) => {
          const isSelf = u.id === currentAdmin.id;
          return (
            <article
              key={u.id}
              className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-neutral-900">
                    {u.fullName ?? "Tanpa Nama"}
                  </h2>
                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-semibold uppercase text-neutral-800">
                    {u.role}
                  </span>
                  {!u.isActive ? (
                    <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                      Nonaktif
                    </span>
                  ) : null}
                  {isSelf ? (
                    <span className="text-xs font-medium text-brand-700">
                      (Akun Anda)
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-neutral-600">
                  {u.email}
                  {u.phone ? ` | WA: +${u.phone}` : ""}
                </p>
              </div>

              {isSelf ? (
                <p className="text-xs text-neutral-500">
                  Akun admin aktif tidak dapat diubah sendiri
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <form
                    action={adminUpdateUserAction}
                    className="flex items-center gap-2"
                  >
                    <input type="hidden" name="userId" value={u.id} />
                    <label className="sr-only" htmlFor={`role-${u.id}`}>
                      Role untuk {u.email}
                    </label>
                    <select
                      id={`role-${u.id}`}
                      name="role"
                      defaultValue={u.role}
                      className="min-h-[40px] rounded-lg border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-900"
                    >
                      <option value="customer">customer</option>
                      <option value="seller">seller</option>
                      <option value="admin">admin</option>
                    </select>
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-brand-200 bg-brand-50 px-3 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                    >
                      Ubah Role
                    </button>
                  </form>

                  <form action={adminUpdateUserAction}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input
                      type="hidden"
                      name="isActive"
                      value={u.isActive ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className={
                        u.isActive
                          ? "inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                          : "inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white hover:bg-brand-700"
                      }
                    >
                      {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
