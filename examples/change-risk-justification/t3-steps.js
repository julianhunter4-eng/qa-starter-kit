/**
 * t3-steps.js: ServiceNow background script (Scripts - Background, scope: global)
 *
 * Creates ATF test T3 from atf-tests.md, with its description and all 7 steps:
 *   "QA Test - Lower Risk Change Justification Optional - Form"
 *    1. Impersonate               - Beth Anglin (itil)
 *    2. Open a New Form           - change_request
 *    3. Set Field Values          - Short description, Risk = High (2)
 *    4. Field State Validation    - justification Mandatory (proves step 6 really changes something)
 *    5. Set Field Values          - Risk = Moderate (3)
 *    6. Field State Validation    - justification Not mandatory
 *    7. Submit a Form             - expect: submitted to server, with no Justification
 *
 * Built from t1-steps.js v3 (same lookups, same safety checks, same read-back).
 * Type is not set: the default Change Model sets Normal and locks the field.
 * Covers AC5 (and AC1 again at step 4).
 *
 * SAFETY
 *   - DRY_RUN = true (default) only looks things up and prints the plan. Nothing is written.
 *   - If the test already exists and has steps, the script stops. If it exists with no steps,
 *     the script reuses it. Otherwise it creates it.
 *   - reset.js does NOT delete this test (it deletes only the T1 Form test by exact name).
 */

var CONFIG = {
    DRY_RUN: true,

    TEST_NAME: 'QA Test - Lower Risk Change Justification Optional - Form',
    TEST_DESCRIPTION: 'Checks that Justification turns optional again when Risk is lowered from High to ' +
                      'Moderate on a new Normal change, and that a Moderate-risk change saves without one. ' +
                      'Covers AC5 (and AC1) of STRY-SAMPLE-003.',
    IMPERSONATE_USER: 'Beth Anglin',          // must have the itil role
    TABLE: 'change_request',
    TYPE: 'normal',
    RISK_HIGH: '2',                           // out-of-box: High = 2, Moderate = 3, Low = 4. Check sys_choice on your instance
    RISK_MODERATE: '3',
    SHORT_DESCRIPTION: 'ATF moderate risk change'
};

var LOG = '[t3-steps] ';

(function run() {

    // ---------- helpers ----------

    function fail(msg) {
        gs.error(LOG + 'STOPPED: ' + msg);
        throw new Error(msg);
    }

    function getOne(table, field, value, extraQuery) {
        var gr = new GlideRecord(table);
        gr.addQuery(field, value);
        if (extraQuery) gr.addEncodedQuery(extraQuery);
        gr.query();
        if (!gr.next()) fail(table + ' with ' + field + ' = "' + value + '" not found');
        var id = gr.getUniqueValue();
        if (gr.next()) fail('More than one ' + table + ' with ' + field + ' = "' + value + '". Make the name unique');
        var found = new GlideRecord(table);
        found.get(id);
        return found;
    }

    function hasRole(userId, roleName) {
        var r = new GlideRecord('sys_user_has_role');
        r.addQuery('user', userId);
        r.addQuery('role.name', roleName);
        r.addQuery('state', 'active');
        r.setLimit(1);
        r.query();
        return r.hasNext();
    }

    // Checks that a choice value really exists on a field (for example risk = 2)
    function hasChoice(table, element, value) {
        var c = new GlideRecord('sys_choice');
        c.addQuery('name', table);
        c.addQuery('element', element);
        c.addQuery('value', value);
        c.addQuery('inactive', false);
        c.setLimit(1);
        c.query();
        return c.hasNext();
    }

    // input name -> atf_input_variable sys_id, for one step config
    function inputVars(stepConfigId) {
        var map = {};
        var v = new GlideRecord('atf_input_variable');
        v.addQuery('model', stepConfigId);
        v.query();
        while (v.next()) map[v.getValue('element')] = v.getUniqueValue();
        return map;
    }

    // Stored value of a choice input (for example Submit a Form's assert type) whose label or
    // value contains `keyword`. ATF input choices live in sys_choice with
    // name = 'var__m_atf_input_variable_<step config sys_id>' and element = the input name.
    function choiceValue(stepConfigId, element, keyword) {
        var seen = [];
        var c = new GlideRecord('sys_choice');
        c.addQuery('name', 'var__m_atf_input_variable_' + stepConfigId);
        c.addQuery('element', element);
        c.addQuery('inactive', false);
        c.query();
        while (c.next()) {
            var label = c.getValue('label'), value = c.getValue('value');
            seen.push(value + ' (' + label + ')');
            if ((label + ' ' + value).toLowerCase().indexOf(keyword) > -1) return value;
        }
        fail('No "' + element + '" choice containing "' + keyword + '" for this step config. ' +
             'Choices found: ' + (seen.join(', ') || 'none'));
    }

    function setInput(stepId, variableId, value) {
        var vv = new GlideRecord('sys_variable_value');
        vv.addQuery('document', 'sys_atf_step');
        vv.addQuery('document_key', stepId);
        vv.addQuery('variable', variableId);
        vv.query();
        if (vv.next()) {
            vv.setValue('value', value);
            vv.update();
        } else {
            vv.initialize();
            vv.setValue('document', 'sys_atf_step');
            vv.setValue('document_key', stepId);
            vv.setValue('variable', variableId);
            vv.setValue('value', value);
            vv.insert();
        }
    }

    function readInput(stepId, variableId) {
        var vv = new GlideRecord('sys_variable_value');
        vv.addQuery('document', 'sys_atf_step');
        vv.addQuery('document_key', stepId);
        vv.addQuery('variable', variableId);
        vv.query();
        return vv.next() ? vv.getValue('value') : null;
    }

    // ---------- 1. look everything up (read-only) ----------

    var beth = getOne('sys_user', 'name', CONFIG.IMPERSONATE_USER, 'active=true');
    if (!hasRole(beth.getUniqueValue(), 'itil')) fail(CONFIG.IMPERSONATE_USER + ' does not have the itil role');
    gs.info(LOG + 'Impersonate user: ' + beth.getValue('name') + ' (itil confirmed)');

    if (!hasChoice(CONFIG.TABLE, 'type', CONFIG.TYPE)) fail('change_request.type has no active choice "' + CONFIG.TYPE + '"');
    if (!hasChoice(CONFIG.TABLE, 'risk', CONFIG.RISK_HIGH)) fail('change_request.risk has no active choice "' + CONFIG.RISK_HIGH + '"');
    if (!hasChoice(CONFIG.TABLE, 'risk', CONFIG.RISK_MODERATE)) fail('change_request.risk has no active choice "' + CONFIG.RISK_MODERATE + '"');
    var cr = new GlideRecord(CONFIG.TABLE);
    if (!cr.isValidField('justification')) fail('change_request has no justification field');
    gs.info(LOG + 'Type "' + CONFIG.TYPE + '", Risk "' + CONFIG.RISK_HIGH + '" and "' + CONFIG.RISK_MODERATE + '" and the justification field all exist');

    // Test: reuse if empty, stop if it already has steps
    var testId = null;
    var t = new GlideRecord('sys_atf_test');
    t.addQuery('name', CONFIG.TEST_NAME);
    t.query();
    if (t.next()) {
        testId = t.getUniqueValue();
        if (t.next()) fail('More than one test named "' + CONFIG.TEST_NAME + '"');
        var ex = new GlideRecord('sys_atf_step');
        ex.addQuery('test', testId);
        ex.query();
        if (ex.getRowCount() > 0) {
            fail('Test "' + CONFIG.TEST_NAME + '" already has ' + ex.getRowCount() +
                 ' step(s). Delete them or the test first. Nothing was changed');
        }
        gs.info(LOG + 'Test exists with no steps, will reuse it (' + testId + ')');
    } else {
        gs.info(LOG + 'Test does not exist yet, will create it');
    }

    var plan = [
        { config: 'Impersonate',
          inputs: { user: beth.getUniqueValue() } },
        { config: 'Open a New Form',
          inputs: { table: CONFIG.TABLE } },
        { config: 'Set Field Values',
          inputs: { table: CONFIG.TABLE,
                    // No type here: the default Change Model sets it and locks the field
                    field_values: 'short_description=' + CONFIG.SHORT_DESCRIPTION +
                                  '^risk=' + CONFIG.RISK_HIGH + '^EQ' } },
        { config: 'Field State Validation',
          inputs: { table: CONFIG.TABLE, mandatory: 'justification' } },
        { config: 'Set Field Values',
          inputs: { table: CONFIG.TABLE, field_values: 'risk=' + CONFIG.RISK_MODERATE + '^EQ' } },
        { config: 'Field State Validation',
          inputs: { table: CONFIG.TABLE, not_mandatory: 'justification' } },
        { config: 'Submit a Form',
          inputs: { assert_type: { choice: 'server' } } }
    ];

    // Resolve configs, input names and choice values before writing anything
    for (var i = 0; i < plan.length; i++) {
        var p = plan[i];
        p.configGr = getOne('sys_atf_step_config', 'name', p.config, 'active=true');
        p.vars = inputVars(p.configGr.getUniqueValue());
        for (var name in p.inputs) {
            if (!p.vars[name]) {
                fail('Step config "' + p.config + '" has no input named "' + name +
                     '". Available inputs: ' + Object.keys(p.vars).join(', '));
            }
            if (p.inputs[name] && p.inputs[name].choice) {
                p.inputs[name] = choiceValue(p.configGr.getUniqueValue(), name, p.inputs[name].choice);
            }
        }
        gs.info(LOG + 'Plan ' + (i + 1) + ': ' + p.config + ' -> ' + JSON.stringify(p.inputs));
    }

    if (CONFIG.DRY_RUN) {
        gs.info(LOG + 'DRY RUN: all lookups passed, nothing written. Set DRY_RUN = false to create the test and steps.');
        return;
    }

    // ---------- 2. create the test (if needed) ----------

    if (!testId) {
        var nt = new GlideRecord('sys_atf_test');
        nt.initialize();
        nt.setValue('name', CONFIG.TEST_NAME);
        nt.setValue('description', CONFIG.TEST_DESCRIPTION);
        nt.setValue('active', true);
        testId = nt.insert();
        if (!testId) fail('Could not create test "' + CONFIG.TEST_NAME + '"');
        gs.info(LOG + 'Created test: ' + CONFIG.TEST_NAME + ' (' + testId + ')');
    } else {
        var et = new GlideRecord('sys_atf_test');
        et.get(testId);
        et.setValue('description', CONFIG.TEST_DESCRIPTION);
        et.update();
    }

    // ---------- 3. create the steps ----------

    var stepIds = {};      // 'S1' -> sys_id
    function fillIds(value) {
        return value.replace(/\{\{S(\d+)\}\}/g, function(m, num) {
            if (!stepIds['S' + num]) fail('Placeholder ' + m + ' used before step ' + num + ' exists');
            return stepIds['S' + num];
        });
    }

    var problems = 0;
    for (var j = 0; j < plan.length; j++) {
        var s = plan[j];

        var step = new GlideRecord('sys_atf_step');
        step.initialize();
        step.setValue('test', testId);
        step.setValue('step_config', s.configGr.getUniqueValue());
        step.setValue('order', j + 1);
        step.setValue('active', true);
        var stepId = step.insert();
        if (!stepId) fail('Insert failed for step ' + (j + 1) + ' "' + s.config + '"');
        stepIds['S' + (j + 1)] = stepId;

        var finalValues = {};
        for (var key in s.inputs) {
            finalValues[key] = fillIds(s.inputs[key]);
            setInput(stepId, s.vars[key], finalValues[key]);
        }

        // Re-save so the step description rebuilds from the inputs
        var saved = new GlideRecord('sys_atf_step');
        saved.get(stepId);
        saved.setForceUpdate(true);
        saved.update();

        // Read back and check
        var got = [], missing = [];
        for (var k in finalValues) {
            var val = readInput(stepId, s.vars[k]);
            got.push(k + '=' + (k === 'script' ? '(script ' + (val ? val.length : 0) + ' chars)' : val));
            if (val !== finalValues[k]) missing.push(k);
        }
        saved.get(stepId);
        gs.info(LOG + 'Created step ' + (j + 1) + ': ' + s.config + ' (' + stepId + ')' +
                '\n    inputs: ' + got.join('; ') +
                '\n    description: ' + saved.getValue('description'));
        if (missing.length) {
            problems++;
            gs.warn(LOG + '  Step ' + (j + 1) + ' input(s) did not save as expected: ' + missing.join(', '));
        }
    }

    gs.info(LOG + 'Done: ' + plan.length + ' steps created' + (problems ? ', ' + problems + ' with input warnings. Check them' : ', all inputs verified') +
            '. Open the test: ' + gs.getProperty('glide.servlet.uri') + 'sys_atf_test.do?sys_id=' + testId);
})();
