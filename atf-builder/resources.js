/**
 * Scripted REST API "ATF Builder" (global): resource scripts.
 * API ID: atf_builder. Base path on the practice PDI: /api/<namespace>/atf_builder (global namespace = company code).
 * Each resource: POST, requires authentication, body JSON. Each one is a single line that hands
 * off to the ATFBuilder Script Include.
 */

// POST /step_input        body: { test, order, input, value }
(function process(request, response) {
    var r = new ATFBuilder().run('setStepInput', request.body.data);
    response.setStatus(r.status);
    response.setBody(r.body);
})(request, response);

// POST /ui_policy_action  body: { policy, table, field, mandatory, visible, read_only }
(function process(request, response) {
    var r = new ATFBuilder().run('addUiPolicyAction', request.body.data);
    response.setStatus(r.status);
    response.setBody(r.body);
})(request, response);

// POST /test              body: { name, description, steps: [ { config, inputs } ] }
(function process(request, response) {
    var r = new ATFBuilder().run('createTest', request.body.data);
    response.setStatus(r.status);
    response.setBody(r.body);
})(request, response);
