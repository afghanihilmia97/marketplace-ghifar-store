import { SettingForm } from "@/features/admin/components/setting-form";
import { getAdminPlatformSettings } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

export default async function AdminSettingsPage() {
  await requireAdminUser("/admin/pengaturan");
  const settings = await getAdminPlatformSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Pengaturan Platform
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Kelola konfigurasi dinamis platform Ghifar Store termasuk pengumuman beranda dan status peluncuran gratis.
        </p>
      </div>

      <SettingForm />

      <section className="space-y-3">
        <h2 className="text-base font-bold text-neutral-900">
          Daftar Konfigurasi Tersimpan ({settings.length})
        </h2>

        {settings.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Belum ada pengaturan platform tersimpan.
          </div>
        ) : (
          <div className="space-y-2.5">
            {settings.map((item) => (
              <article
                key={item.key}
                className="rounded-xl border border-neutral-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="text-sm font-bold text-brand-800">
                    {item.key}
                  </code>
                  <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs font-medium text-neutral-700">
                    {item.isPublic ? "Publik" : "Privat Admin"}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-neutral-900">
                  {item.valueText || "(kosong)"}
                </p>
                {item.description ? (
                  <p className="mt-1 text-xs text-neutral-500">
                    {item.description}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
