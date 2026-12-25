import type { PropsWithChildren, ReactNode } from 'react';
import { Link } from 'react-router';

interface PageLayoutProps extends PropsWithChildren {
  title: string;
  footer?: ReactNode;
}

export function PageLayout({ title, footer, children }: PageLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col border-line xl:border-x">
      <title>{title}</title>
      <header className="border-line border-b px-4 py-4 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-2.5 font-medium">
          <span aria-hidden="true" className="size-3 bg-sage" />
          News search engine
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      {footer && (
        <footer className="border-line border-t px-4 py-4 font-mono text-muted text-xs sm:px-8">{footer}</footer>
      )}
    </div>
  );
}
