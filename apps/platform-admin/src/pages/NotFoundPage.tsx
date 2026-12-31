import { Link } from "react-router-dom";
import { buttonVariants } from "@store-builder/ui";
import { EmptyBlock } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { useLandingPath } from "@/lib/nav";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "Page not found",
    message: "There's nothing at this address in the admin console.",
    back: "Back to the console",
  },
  ar: {
    title: "الصفحة غير موجودة",
    message: "لا يوجد شيء على هذا العنوان في لوحة الإدارة.",
    back: "العودة إلى لوحة الإدارة",
  },
} satisfies Messages;

export function NotFoundPage() {
  const tx = useT(STRINGS);
  const landing = useLandingPath();
  return (
    <div>
      <PageHeader title={tx.title} />
      <EmptyBlock
        message={tx.message}
        action={
          landing && (
            <Link to={landing} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {tx.back}
            </Link>
          )
        }
      />
    </div>
  );
}
