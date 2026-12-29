import { useState } from 'react'

interface PictureProps {
  readonly url: string | undefined
  /** Keeps its place with a drawing when there is no picture; without this it is gone. */
  readonly keepsPlace?: boolean
}

/** A picture straight from the paper, without telling it where the reader is. */
export function Picture({ url, keepsPlace = false }: PictureProps) {
  const [failed, setFailed] = useState<string>()
  const isMissing = url === undefined || url === failed
  if (isMissing && !keepsPlace) return null
  return (
    <div className="picture">
      {isMissing ? (
        <Sunrise />
      ) : (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(url)}
        />
      )}
    </div>
  )
}

/** The app icon as a picture: the sun rises out of the lines of the paper. */
const Sunrise = () => (
  <svg className="sunrise" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <rect width="160" height="90" />
    {[46, 36, 26].map((radius) => (
      <path key={radius} d={`M${80 - radius} 58a${radius} ${radius} 0 0 1 ${2 * radius} 0z`} />
    ))}
    {[80, 56].map((width, line) => (
      <rect key={width} x={80 - width / 2} y={64 + line * 11} width={width} height="6" rx="3" />
    ))}
  </svg>
)
