import { useState } from 'react';

export function ArticleImage({ url }: { url: string | null }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  if (!url || url === brokenUrl) return <div aria-hidden="true" className="grid-pattern size-full bg-paper" />;
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      className="size-full bg-paper object-[50%_20%] object-cover"
      onError={() => setBrokenUrl(url)}
    />
  );
}
