import { adminToggleCategoryAction } from "@/features/admin/actions";
import { AddCategoryForm } from "@/features/admin/components/add-category-form";
import { getAdminCategories } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

export default async function AdminCategoriesPage() {
  await requireAdminUser("/admin/kategori");
  const categories = await getAdminCategories();
  const rootCategories = categories.filter((c) => c.parentId === null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Manajemen Kategori ({categories.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Kelola kategori utama dan sub-kategori katalog produk Ghifar Store.
        </p>
      </div>

      <AddCategoryForm parentOptions={rootCategories} />

      <div className="space-y-2.5">
        {categories.map((cat) => (
          <article
            key={cat.id}
            className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-neutral-900">
                  {cat.name}
                </h2>
                {cat.parentName ? (
                  <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs text-neutral-600">
                    Sub dari {cat.parentName}
                  </span>
                ) : (
                  <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                    Utama
                  </span>
                )}
                {!cat.isActive ? (
                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
                    Nonaktif
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Slug: {cat.slug} | Urutan: {cat.sortOrder}
              </p>
            </div>

            <form action={adminToggleCategoryAction}>
              <input type="hidden" name="categoryId" value={cat.id} />
              <input
                type="hidden"
                name="nextActive"
                value={cat.isActive ? "false" : "true"}
              />
              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
              >
                {cat.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
