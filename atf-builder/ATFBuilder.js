/**
 * ATFBuilder: Script Include (global, NOT client callable)
 *
 * Server-side helper behind the "ATF Builder" Scripted REST API. It does what the background
 * scripts did (writing ATF step inputs and UI Policy Action links), which the REST Table API
 * can't do because of ACLs on sys_variable_value and sys_ui_policy_action.ui_policy.
 *
 * Guard rails:
 *   - Caller must have the admin role. Admins can already do all of this with background
 *     scripts, so the API adds no new privilege. It only makes it reachable over REST.
 *   - Tests are only created or changed if their name starts with the prefix in system
 *     property x_atf_builder.test_name_prefix (default "QA Test - ").
 *   - Only three fixed operations. Nothing evaluates code sent in a request, except that a
 *     Run Server Side Script step's script input is stored as text and only run by ATF.
 *   - Every write is read back and returned, so the caller can verify it.
 */
var ATFBuilder = Class.create();
ATFBuilder.prototype = {
    initialize: function () {
        this.PREFIX = gs.getProperty('x_atf_builder.test_name_prefix', 'QA Test - ');
    },

    // ---------- entry point used by every REST resource ----------
    run: function (method, data) {
        try {
            if (!gs.hasRole('admin')) this._fail(403, 'ATF Builder requires the admin role');
            if (!data || typeof data !== 'object') this._fail(400, 'Request body must be JSON');
            return { status: 200, body: { ok: true, result: this[method](data) } };
        } catch (e) {
            return { status: e.status || 500, body: { ok: false, error: e.message || String(e) } };
        }
    },

    // ---------- operation 1: set one input on an existing step ----------
    // body: { test: "<test name>", order: 1, input: "field_values", value: "..." }
    setStepInput: function (d) {
        var test = this._test(d.test);
        var step = this._step(test.getUniqueValue(), d.order);
        var vars = this._inputVars(step.getValue('step_config'));
        if (!vars[d.input]) this._fail(400, 'Step ' + d.order + ' has no input "' + d.input + '". Inputs: ' + Object.keys(vars).join(', '));
        if (typeof d.value !== 'string') this._fail(400, '"value" must be a string');

        var before = this._readInput(step.getUniqueValue(), vars[d.input]);
        this._setInput(step.getUniqueValue(), vars[d.input], d.value);
        this._resave(step.getUniqueValue());
        var after = this._readInput(step.getUniqueValue(), vars[d.input]);
        if (after !== d.value) this._fail(500, 'Value did not save; it reads: ' + after);
        return { step: step.getUniqueValue(), order: Number(d.order), input: d.input, before: before, after: after,
                 description: this._desc(step.getUniqueValue()) };
    },

    // ---------- operation 2: add an action to a UI Policy ----------
    // body: { policy: "<UI Policy short description>", table: "incident", field: "cmdb_ci",
    //         mandatory: "true"|"false"|"ignore", visible: ..., read_only: ... }
    addUiPolicyAction: function (d) {
        var pol = this._getOne('sys_ui_policy', 'short_description', d.policy, 'table=' + d.table);
        var td = new GlideRecord(d.table);
        if (!td.isValid() || !td.isValidField(d.field)) this._fail(400, 'No field "' + d.field + '" on table "' + d.table + '"');
        var ex = new GlideRecord('sys_ui_policy_action');
        ex.addQuery('ui_policy', pol.getUniqueValue());
        ex.addQuery('field', d.field);
        ex.query();
        if (ex.hasNext()) this._fail(409, 'Policy already has an action on ' + d.field);

        var ok = { 'true': 1, 'false': 1, 'ignore': 1 };
        var m = d.mandatory || 'ignore', v = d.visible || 'ignore', r = d.read_only || 'ignore';
        if (!ok[m] || !ok[v] || !ok[r]) this._fail(400, 'mandatory/visible/read_only must be "true", "false" or "ignore"');

        var a = new GlideRecord('sys_ui_policy_action');
        a.initialize();
        a.setValue('ui_policy', pol.getUniqueValue());
        a.setValue('table', d.table);
        a.setValue('field', d.field);
        a.setValue('mandatory', m);
        a.setValue('visible', v);
        a.setValue('disabled', r);
        var id = a.insert();
        var chk = new GlideRecord('sys_ui_policy_action');
        if (!id || !chk.get(id) || chk.getValue('ui_policy') !== pol.getUniqueValue()) this._fail(500, 'Action not created or not linked');
        return { action: id, policy: d.policy, field: d.field, mandatory: chk.getValue('mandatory'),
                 visible: chk.getValue('visible'), read_only: chk.getValue('disabled') };
    },

    // ---------- operation 3: create a test with all its steps ----------
    // body: { name, description, steps: [ { config: "Impersonate", inputs: { user: "<sys_id>" } },
    //         { config: "Submit a Form", inputs: { assert_type: { choice: "cancel" } } }, ... ] }
    // A value may contain {{S<n>}}, which is replaced by step n's sys_id (for data pills).
    createTest: function (d) {
        if (!d.name || d.name.indexOf(this.PREFIX) !== 0) this._fail(400, 'Test name must start with "' + this.PREFIX + '"');
        if (!(d.steps instanceof Array) || !d.steps.length) this._fail(400, '"steps" must be a non-empty array');

        // Resolve everything before writing anything
        var plan = [];
        for (var i = 0; i < d.steps.length; i++) {
            var s = d.steps[i];
            var cfg = this._getOne('sys_atf_step_config', 'name', s.config, 'active=true');
            var vars = this._inputVars(cfg.getUniqueValue());
            var inputs = {};
            for (var n in (s.inputs || {})) {
                if (!vars[n]) this._fail(400, 'Step ' + (i + 1) + ' (' + s.config + ') has no input "' + n + '". Inputs: ' + Object.keys(vars).join(', '));
                var val = s.inputs[n];
                inputs[n] = (val && typeof val === 'object' && val.choice) ? this._choice(cfg.getUniqueValue(), n, val.choice) : String(val);
            }
            plan.push({ config: s.config, cfgId: cfg.getUniqueValue(), vars: vars, inputs: inputs });
        }

        var testId = null;
        var t = new GlideRecord('sys_atf_test');
        t.addQuery('name', d.name);
        t.query();
        if (t.next()) {
            testId = t.getUniqueValue();
            var st = new GlideRecord('sys_atf_step');
            st.addQuery('test', testId);
            st.query();
            if (st.hasNext()) this._fail(409, 'Test "' + d.name + '" already has steps. Nothing changed');
        } else {
            var nt = new GlideRecord('sys_atf_test');
            nt.initialize();
            nt.setValue('name', d.name);
            nt.setValue('description', d.description || '');
            nt.setValue('active', true);
            testId = nt.insert();
            if (!testId) this._fail(500, 'Could not create the test');
        }

        var ids = {}, out = [], self = this;
        for (var j = 0; j < plan.length; j++) {
            var p = plan[j];
            var step = new GlideRecord('sys_atf_step');
            step.initialize();
            step.setValue('test', testId);
            step.setValue('step_config', p.cfgId);
            step.setValue('order', j + 1);
            step.setValue('active', true);
            var sid = step.insert();
            if (!sid) this._fail(500, 'Insert failed for step ' + (j + 1));
            ids['S' + (j + 1)] = sid;

            var bad = [];
            for (var k in p.inputs) {
                var v2 = p.inputs[k].replace(/\{\{S(\d+)\}\}/g, function (m0, num) {
                    if (!ids['S' + num]) self._fail(400, m0 + ' used before step ' + num + ' exists');
                    return ids['S' + num];
                });
                this._setInput(sid, p.vars[k], v2);
                if (this._readInput(sid, p.vars[k]) !== v2) bad.push(k);
            }
            this._resave(sid);
            out.push({ order: j + 1, config: p.config, step: sid, description: this._desc(sid), unsaved_inputs: bad });
        }
        return { test: testId, name: d.name, steps: out };
    },

    // ---------- helpers ----------
    _fail: function (status, msg) { var e = new Error(msg); e.status = status; throw e; },

    _getOne: function (table, field, value, extra) {
        var gr = new GlideRecord(table);
        gr.addQuery(field, value);
        if (extra) gr.addEncodedQuery(extra);
        gr.query();
        if (!gr.next()) this._fail(404, table + ' with ' + field + ' = "' + value + '" not found');
        var id = gr.getUniqueValue();
        if (gr.next()) this._fail(409, 'More than one ' + table + ' with ' + field + ' = "' + value + '"');
        var one = new GlideRecord(table);
        one.get(id);
        return one;
    },

    _test: function (name) {
        if (!name || String(name).indexOf(this.PREFIX) !== 0) this._fail(400, 'Test name must start with "' + this.PREFIX + '"');
        return this._getOne('sys_atf_test', 'name', name);
    },

    _step: function (testId, order) {
        var s = new GlideRecord('sys_atf_step');
        s.addQuery('test', testId);
        s.addQuery('order', order);
        s.query();
        if (!s.next()) this._fail(404, 'No step with order ' + order);
        return s;
    },

    _inputVars: function (cfgId) {
        var map = {}, v = new GlideRecord('atf_input_variable');
        v.addQuery('model', cfgId);
        v.query();
        while (v.next()) map[v.getValue('element')] = v.getUniqueValue();
        return map;
    },

    // ATF input choices live in sys_choice: name = var__m_atf_input_variable_<config sys_id>
    _choice: function (cfgId, element, keyword) {
        var seen = [], c = new GlideRecord('sys_choice');
        c.addQuery('name', 'var__m_atf_input_variable_' + cfgId);
        c.addQuery('element', element);
        c.addQuery('inactive', false);
        c.query();
        while (c.next()) {
            seen.push(c.getValue('value'));
            if ((c.getValue('label') + ' ' + c.getValue('value')).toLowerCase().indexOf(String(keyword).toLowerCase()) > -1) return c.getValue('value');
        }
        this._fail(400, 'No "' + element + '" choice matching "' + keyword + '". Choices: ' + seen.join(', '));
    },

    _setInput: function (stepId, varId, value) {
        var vv = new GlideRecord('sys_variable_value');
        vv.addQuery('document', 'sys_atf_step');
        vv.addQuery('document_key', stepId);
        vv.addQuery('variable', varId);
        vv.query();
        if (vv.next()) { vv.setValue('value', value); vv.update(); return; }
        vv.initialize();
        vv.setValue('document', 'sys_atf_step');
        vv.setValue('document_key', stepId);
        vv.setValue('variable', varId);
        vv.setValue('value', value);
        vv.insert();
    },

    _readInput: function (stepId, varId) {
        var vv = new GlideRecord('sys_variable_value');
        vv.addQuery('document', 'sys_atf_step');
        vv.addQuery('document_key', stepId);
        vv.addQuery('variable', varId);
        vv.query();
        return vv.next() ? vv.getValue('value') : null;
    },

    _resave: function (stepId) {
        var s = new GlideRecord('sys_atf_step');
        if (s.get(stepId)) { s.setForceUpdate(true); s.update(); }
    },

    _desc: function (stepId) {
        var s = new GlideRecord('sys_atf_step');
        return s.get(stepId) ? s.getValue('description') : '';
    },

    type: 'ATFBuilder'
};
