interface ImgProps {
  /** Com `widths`, caminho sem extensão e arquivos `${src}-${w}.webp`; sem, o arquivo .webp (extensão opcional). */
  src: string
  alt: string
  widths?: number[]
  sizes?: string
  className?: string
  width?: number
  height?: number
  eager?: boolean
}

/** Imagem responsiva em WebP com carregamento preguiçoso e dimensões reservadas (sem salto de layout). */
export function Img({ src, alt, widths, sizes = '100vw', className, width = 1200, height = 1500, eager }: ImgProps) {
  const main = widths ? `${src}-${widths[widths.length - 1]}.webp` : src.endsWith('.webp') ? src : `${src}.webp`
  return (
    <img
      className={className}
      src={main}
      srcSet={widths?.map((w) => `${src}-${w}.webp ${w}w`).join(', ')}
      sizes={widths ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}
