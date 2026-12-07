type SectionProps = {
  children: React.ReactNode;
  id: string;
  title?: string;
};

export default function Section({ children, id, title }: SectionProps) {
  return (
    <section id={id} aria-labelledby={title ? `${id}-title` : undefined} className='px-4 py-4  max-w-3xl mx-auto scroll-mt-20 mt-20'>
      {title && <h2 id={`${id}-title`} className="text-4xl">{title}</h2>}
      {children}
    </section>
  )
}