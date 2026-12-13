export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <article className="wrap reading">
      <h1 className="page-title">{title}<span className="text-accent">.</span></h1>
      <p className="meta mt-5">Last updated {updated}</p>
      <div className="legal-prose mt-11">{children}</div>
    </article>
  );
}
