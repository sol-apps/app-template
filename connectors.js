/* connectors.js: the page's half of connecting an account, such as Gmail.
 *
 * Delivered by the template and checked by CI: use it, don't edit it. Load it after
 * pb-auth.js. Everything here is about the signed-in person's own account.
 *
 *   await Connectors.finish()             call once on load: completes a connection the person
 *                                         has just allowed. {connector, account}, {error}, or
 *                                         null when they haven't come back from connecting
 *   await Connectors.status('gmail')      {connected, account}
 *   await Connectors.connect('gmail')     from a click: leaves for the other system's own
 *                                         consent page, and comes back to this page
 *   await Connectors.disconnect('gmail')
 *
 * An app route that answers {reconnect: true} means the same as not connected: show the
 * connect button.
 */
const Connectors = (() => {
  const send = (path, method, body) =>
    PBAuth.getClient().send('/api/connectors/' + path, { method: method, body: body });
  const one = (id) => encodeURIComponent(id);

  const WHY = {
    declined: 'You didn’t allow access, so nothing was connected.',
    partial: 'Some of the access this app needs was left unticked, so nothing was connected.',
    failed: 'The connection didn’t work. Please try again.',
  };

  async function finish() {
    const q = new URLSearchParams(location.search);
    const code = q.get('gl_connect');
    const error = q.get('gl_connect_error');
    if (!code && !error) return null;
    // The code works once, so a reload must not offer it again.
    q.delete('gl_connect');
    q.delete('gl_connect_error');
    const rest = q.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    if (error) return { error: WHY[error] || WHY.failed };
    try {
      return await send('finish', 'POST', { code: code });
    } catch (err) {
      return { error: (err && err.response && err.response.error) || WHY.failed };
    }
  }

  async function connect(id) {
    const { url } = await send(one(id) + '/connect', 'POST', { return_to: location.pathname });
    // The shelf shows apps in a frame, and consent pages refuse to load in one.
    try {
      window.top.location.href = url;
    } catch (err) {
      window.open(url, '_blank', 'noopener');
    }
  }

  return {
    finish: finish,
    connect: connect,
    status: (id) => send(one(id), 'GET'),
    disconnect: (id) => send(one(id), 'DELETE'),
  };
})();
