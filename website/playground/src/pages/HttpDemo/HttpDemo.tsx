export default function HttpDemo({ hidden }: { hidden: boolean }) {
  return (
    <section hidden={hidden} aria-label="HTTP setup">
      <h2>Run the HTTP demo locally</h2>
      <p>
        To exchange messages between a visitor and an agent, start the{' '}
        <a
          href="https://github.com/reglyph/landing/tree/develop/playground"
          target="_blank"
          rel="noopener"
        >
          standalone playground
        </a>{' '}
        with its local server. Follow the setup guide to open both views.
      </p>
      <a
        href="../../guides/connecting-your-api/#run-the-local-demo"
        target="_blank"
        rel="noopener"
        style={{ color: '#7baaff', textDecoration: 'underline' }}
      >
        Open the setup guide ↗
      </a>
    </section>
  );
}
