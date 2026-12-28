import { CALL_PHRASES } from '../../lib/es';

/** Questions to ask on the phone, in Spanish with the English to read out. */
export function EsCallPhrases() {
  return (
    <section className="card p-6">
      <h2 className="font-display text-xl uppercase tracking-tight text-ink">
        Qué decir si contestan en inglés
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-charcoal-700">
        No todas las compañías tienen a alguien que hable español. Estas preguntas le sirven por
        teléfono o por mensaje de texto.
      </p>
      <dl className="mt-4 divide-y divide-border text-sm">
        {CALL_PHRASES.map((p) => (
          <div key={p.en} className="py-2.5">
            <dt className="text-charcoal-700">{p.es}</dt>
            <dd lang="en" className="font-semibold text-ink">
              {p.en}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
