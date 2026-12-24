import { t } from '../strings';
import { LICENCES } from './texts';

export default function Licences() {
  return (
    <main id="main" className="page prose">
      <h1>{t.licences.title}</h1>
      <p>{t.licences.intro}</p>
      {LICENCES.map(({ name, text }) => (
        <section key={name}>
          <h2>{name}</h2>
          <pre className="licence" lang="en">{text}</pre>
        </section>
      ))}
    </main>
  );
}
