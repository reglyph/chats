export default function HttpDemo({ hidden }: { hidden: boolean }) {
  return (
    <section hidden={hidden} aria-label="HTTP setup">
      <h2>Run the HTTP demo locally</h2>
      <p>
        This example connects a visitor and an agent to a temporary server. Run{' '}
        <code>npm run demo</code> in the{' '}
        <a
          href="https://github.com/reglyph/landing/tree/master/playground"
          target="_blank"
          rel="noopener"
        >
          landing playground
        </a>{' '}
        and open the visitor URL printed in your terminal.
      </p>
      <a
        href="/guides/connecting-your-api/"
        target="_blank"
        rel="noopener"
        style={{ color: '#7baaff', textDecoration: 'underline' }}
      >
        Read the API guide ↗
      </a>
    </section>
  );
}
