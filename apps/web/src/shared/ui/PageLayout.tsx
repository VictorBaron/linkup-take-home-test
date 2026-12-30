import type { PropsWithChildren, ReactNode } from 'react';
import { Link } from 'react-router';

interface PageLayoutProps extends PropsWithChildren {
  title: string;
  homePath: string;
  headerAction: ReactNode;
  footer?: ReactNode;
}

export function PageLayout({ title, homePath, headerAction, footer, children }: PageLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col border-line xl:border-x">
      <title>{title}</title>
      <header className="flex flex-wrap items-center justify-between gap-3 border-line border-b px-4 py-3 sm:px-8">
        <Link to={homePath} className="inline-flex items-center gap-2.5 font-medium">
          <span aria-hidden="true" className="size-3 bg-sage" />
          News search engine
        </Link>
        {headerAction}
      </header>
      <main className="flex-1">{children}</main>
      {footer && (
        <footer className="border-line border-t px-4 py-4 font-mono text-muted text-xs sm:px-8">{footer}</footer>
      )}
    </div>
  );
}
