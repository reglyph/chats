export default function HttpDemo({ hidden }: { hidden: boolean }) {
  return (
    <section hidden={hidden} aria-label="HTTP setup">
      <h2>Run the HTTP demo locally</h2>
      <p>
        Start the{' '}
        <a
          href="https://github.com/reglyph/chats/tree/master/examples/tanstack-ws"
          target="_blank"
          rel="noopener"
        >
          local example
        </a>{' '}
        with <code>npm run demo</code> after installing the repository
        dependencies. Send a message from the HTTP quick start and watch it
        arrive in the agent view over WebSocket.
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
