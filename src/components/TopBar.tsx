import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Sticky title bar with an optional back link and trailing actions. */
export function TopBar({
  title,
  back,
  children,
  titleClassName = "",
}: {
  title: React.ReactNode;
  back?: string;
  children?: React.ReactNode;
  titleClassName?: string;
}) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-md">
      <div className="flex h-[52px] items-center gap-1 px-1">
        {back ? (
          <Link href={back} aria-label="Geri" className="grid size-11 shrink-0 place-items-center">
            <ChevronLeft size={30} strokeWidth={1.8} />
          </Link>
        ) : (
          <span className="w-3 shrink-0" />
        )}
        <h1 className={`min-w-0 flex-1 truncate text-base font-bold ${back ? "" : ""} ${titleClassName}`}>{title}</h1>
        {children ?? <span className="size-11 shrink-0" />}
      </div>
    </header>
  );
}
