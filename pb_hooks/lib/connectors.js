/*
 * connectors.js: how this app's server side reaches another system, such as Gmail.
 *
 * Delivered by the template and checked by CI: use it, don't edit it. AGENT.md
 * ("Connectors") is the guide. The app never sees a token. It asks the platform's connector
 * service to run one named operation for one signed-in person, and the service checks that
 * against the connectors this app's spec.json declared when it was reviewed.
 *
 *   const connectors = require(__hooks + "/lib/connectors.js");
 *   connectors.call(e.auth, "gmail", "list_messages", { maxResults: 20 })   the answer's data
 *   connectors.people("gmail")          [{user, account}]: who has connected (scheduled jobs)
 *   connectors.answer(e, () => {...})   run a handler body, and turn a connector's refusal
 *                                       into {error, reconnect} for the page
 *
 * A refusal is thrown as an Error with .status, and .reconnect = true when the person has
 * to connect their account (again).
 *
 * In a local run (GREENLIGHT_IDENTITY_MODE=local) there is no service and no real account:
 * answers come from pb_hooks/lib/connector-samples.js, which you write, with made-up data:
 *
 *   module.exports = { gmail: { list_messages: (args) => ({ messages: [...] }) } };
 */

function local() {
  return $os.getenv("GREENLIGHT_IDENTITY_MODE") === "local";
}

function refusal(status, message, reconnect) {
  const err = new Error(message);
  err.status = status;
  err.reconnect = !!reconnect;
  return err;
}

function idOf(user) {
  const id = typeof user === "string" ? user : user && user.id;
  if (!id) throw refusal(401, "sign in first");
  return id;
}

function ask(name, body) {
  if (local()) return pretend(name, body);
  let res;
  try {
    res = $http.send({
      url: ($os.getenv("GL_CONNECTD_URL") || "http://127.0.0.1:3300") + "/v1/" + name,
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      timeout: 50,
    });
  } catch (err) {
    console.log("[connectors] " + name + ": " + err);
    throw refusal(502, "the connector service did not answer");
  }
  const json = res.json || {};
  if (res.statusCode === 200) return json;
  throw refusal(res.statusCode, json.error || "the connector service answered " + res.statusCode, json.reconnect);
}

// The local stand-in: connecting always succeeds, and lasts until the server restarts.
function pretend(name, body) {
  const store = $app.store();
  const key = "connector:" + body.connector + ":" + body.user;
  const account = "you@example.com";
  if (name === "connect") {
    return { url: body.return_to + "?gl_connect=local." + body.connector };
  }
  if (name === "finish") {
    const connector = String(body.code || "").split("local.")[1];
    if (!connector) throw refusal(400, "that account was not connected by you in this app; connect it again");
    store.set("connector:" + connector + ":" + body.user, true);
    return { connector: connector, account: account };
  }
  if (name === "disconnect") {
    store.remove(key);
    return { connected: false };
  }
  if (name === "status") return { connected: !!store.get(key), account: store.get(key) ? account : "" };

  if (name === "people") {
    const users = $app.findAllRecords("users");
    const out = [];
    for (let i = 0; i < users.length; i++) {
      if (store.get("connector:" + body.connector + ":" + users[i].id)) out.push({ user: users[i].id, account: account });
    }
    return { people: out };
  }
  if (!store.get(key)) throw refusal(409, "this person has not connected " + body.connector, true);
  let samples;
  try {
    samples = require(__hooks + "/lib/connector-samples.js");
  } catch (err) {
    throw refusal(500, "a local run needs pb_hooks/lib/connector-samples.js: " + err);
  }
  const sample = (samples[body.connector] || {})[body.operation];
  if (!sample) throw refusal(500, "connector-samples.js has nothing for " + body.connector + "." + body.operation);
  return { data: typeof sample === "function" ? sample(body.args) : sample };
}

module.exports = {
  call: (user, connector, operation, args) =>
    ask("call", { connector: connector, operation: operation, user: idOf(user), args: args || {} }).data,
  people: (connector) => ask("people", { connector: connector }).people,
  status: (user, connector) => ask("status", { connector: connector, user: idOf(user) }),
  connect: (user, connector, returnTo) =>
    ask("connect", { connector: connector, user: idOf(user), return_to: returnTo || "/" }),
  finish: (user, code) => ask("finish", { user: idOf(user), code: code }),
  disconnect: (user, connector) => ask("disconnect", { connector: connector, user: idOf(user) }),

  answer: (e, work) => {
    try {
      return e.json(200, work());
    } catch (err) {
      if (!err || !err.status) throw err;
      return e.json(err.status, { error: err.message, reconnect: !!err.reconnect });
    }
  },
};
