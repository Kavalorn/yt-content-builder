import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { buttonVariants } from "@/shared/ui";
import { JobBoard } from "@/widgets/job-board";

/**
 * Одна задача на весь екран.
 *
 * Панелі кроків показують кадри, плеєр і мініатюру — усе це раніше жило в
 * колонці, від якої третину забирав список задач. Тепер ширина вся: відео в
 * панелі публікації видно як відео, а не як смужку.
 *
 * Задача береться з адреси, а не з вибраного десь у пам'яті, тож «нічого не
 * вибрано» тут більше не буває: або є `/jobs/<id>`, або цієї сторінки немає.
 * Якщо задачі з таким номером на сервері немає, про це скаже сама панель —
 * помилкою запиту, а не порожнім екраном.
 */
export function JobPage() {
  const { jobId } = useParams<{ jobId: string }>();

  return (
    <>
      <div className="flex items-center gap-3">
        <Link className={buttonVariants({ variant: "ghost", size: "sm" })} href="/">
          <ArrowLeftIcon />
          до задач
        </Link>
      </div>

      <JobBoard key={jobId} jobId={jobId} />
    </>
  );
}
