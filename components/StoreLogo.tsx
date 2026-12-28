// Logo de la fiche Google (ou initiale si aucun). Image servie par Google, non stockée chez Insidy.
export function StoreLogo({ src, name, size = 40 }: { src: string | null; name: string; size?: number }) {
  const style = { width: size, height: size };
  if (!src) {
    return (
      <span aria-hidden style={style} className="flex shrink-0 items-center justify-center rounded-full bg-lilas font-bold">
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={`Logo ${name}`} style={style} className="shrink-0 rounded-full border border-border object-cover" referrerPolicy="no-referrer" />
  );
}
