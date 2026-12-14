import { adminToggleDistrictAction } from "@/features/admin/actions";
import { AddDistrictForm } from "@/features/admin/components/add-district-form";
import { AddVillageForm } from "@/features/admin/components/add-village-form";
import { getAdminDistricts } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

export default async function AdminDistrictsPage() {
  await requireAdminUser("/admin/wilayah");
  const districts = await getAdminDistricts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Manajemen Wilayah & Kecamatan Pilot ({districts.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Tambahkan kota/kecamatan baru untuk ekspansi wilayah dan tentukan kecamatan pilot secara dinamis.
        </p>
      </div>

      <AddDistrictForm />

      <AddVillageForm districts={districts} />

      <div className="space-y-3">
        {districts.map((dist) => (
          <article
            key={dist.id}
            className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-neutral-900">
                    {dist.name}
                  </h2>
                  {dist.isPilot ? (
                    <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                      Kecamatan Pilot
                    </span>
                  ) : null}
                  {!dist.isActive ? (
                    <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-600">
                      Nonaktif
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-neutral-600">
                  {dist.cityName}, {dist.provinceName} | {dist.villageCount} kelurahan terdaftar
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <form action={adminToggleDistrictAction}>
                  <input type="hidden" name="districtId" value={dist.id} />
                  <input type="hidden" name="field" value="is_pilot" />
                  <input
                    type="hidden"
                    name="nextValue"
                    value={dist.isPilot ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-brand-200 bg-brand-50 px-3.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                  >
                    {dist.isPilot ? "Hapus Status Pilot" : "Jadikan Pilot"}
                  </button>
                </form>

                <form action={adminToggleDistrictAction}>
                  <input type="hidden" name="districtId" value={dist.id} />
                  <input type="hidden" name="field" value="is_active" />
                  <input
                    type="hidden"
                    name="nextValue"
                    value={dist.isActive ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                  >
                    {dist.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </form>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
