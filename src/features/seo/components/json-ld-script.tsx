type JsonLdScriptProps = {
  data: Record<string, unknown>;
};

export function JsonLdScript({ data }: JsonLdScriptProps) {
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}
