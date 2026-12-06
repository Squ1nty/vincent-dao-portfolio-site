type SectionProps = {
  children: React.ReactNode;
  id: string;
  title?: string;
};

export default function Section({ children, id, title }: SectionProps) {
  return (
    <section id={id} aria-labelledby={title ? `${id}-title` : undefined} className='scroll-mt-20 first:mt-20 text-center'>
      {title && <h2 id={`${id}-title`} className="text-4xl">{title}</h2>}
      {children}
    </section>
  )
}