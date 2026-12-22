/// <reference path="../pb_data/types.d.ts" />
/*
 * connectors.pb.js: the routes behind connectors.js in the page: is my account connected,
 * connect it, finish connecting, disconnect it. Delivered by the template and checked by CI:
 * use it, don't edit it. Always about the signed-in person, never one the page names.
 */

routerAdd("GET", "/api/connectors/{connector}", (e) => {
  const c = require(__hooks + "/lib/connectors.js");
  return c.answer(e, () => c.status(e.auth, e.request.pathValue("connector")));
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/connectors/{connector}/connect", (e) => {
  const c = require(__hooks + "/lib/connectors.js");
  const back = String((e.requestInfo().body || {}).return_to || "/");
  return c.answer(e, () => c.connect(e.auth, e.request.pathValue("connector"), back));
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/connectors/finish", (e) => {
  const c = require(__hooks + "/lib/connectors.js");
  const code = String((e.requestInfo().body || {}).code || "");
  return c.answer(e, () => c.finish(e.auth, code));
}, $apis.requireAuth("users"));

routerAdd("DELETE", "/api/connectors/{connector}", (e) => {
  const c = require(__hooks + "/lib/connectors.js");
  return c.answer(e, () => c.disconnect(e.auth, e.request.pathValue("connector")));
}, $apis.requireAuth("users"));
