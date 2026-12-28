import { useState } from 'react'

/** A picture straight from the paper, without telling it where the reader is. Gone if it fails. */
export function Picture({ url }: { url: string | undefined }) {
  const [failed, setFailed] = useState<string>()
  if (url === undefined || url === failed) return null
  return (
    <div className="picture">
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(url)}
      />
    </div>
  )
}
