/**
 * reset.js: ServiceNow background script (Scripts - Background, scope: global)
 *
 * Resets the change risk demo (STRY-SAMPLE-003) on a developer instance by deleting:
 *   1. ATF test "QA Test - High Risk Change Needs Justification - Form",
 *      its steps and its run results
 *   2. UI Policy "Change - High risk Normal requires Justification" and its UI Policy Actions
 *   3. Business Rule "Block High risk change w/o Justification"
 *
 * SAFETY
 *   - DRY_RUN = true (default) only finds the records and prints what it would delete.
 *   - Everything is found by exact name and table. No sys_ids are hardcoded.
 *   - Stops if a name matches more than one record.
 *   - After deleting, it checks that each record is gone.
 *   - Deletes are permanent (no Trash). Changes ATF created during runs were already rolled back.
 */

var DRY_RUN = true;

var TEST_NAME = 'QA Test - High Risk Change Needs Justification - Form';
var TABLE = 'change_request';
var POLICY_NAME = 'Change - High risk Normal requires Justification';
var BR_NAME = 'Block High risk change w/o Justification';

(function () {
    var LOG = '[reset] ';
    function stop(msg) { gs.error(LOG + 'STOPPED: ' + msg); throw new Error(msg); }

    // Returns the sys_id of the one record matching, null if none, stops if more than one
    function findOne(table, query, label) {
        var gr = new GlideRecord(table);
        gr.addEncodedQuery(query);
        gr.query();
        if (!gr.next()) { gs.info(LOG + label + ': not found (nothing to delete)'); return null; }
        var id = gr.getUniqueValue();
        if (gr.next()) stop('More than one ' + label + ' matches. Check by hand');
        return id;
    }

    function count(table, query) {
        var ga = new GlideAggregate(table);
        ga.addEncodedQuery(query);
        ga.addAggregate('COUNT');
        ga.query();
        return ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
    }

    function deleteAll(table, query) {
        var gr = new GlideRecord(table);
        gr.addEncodedQuery(query);
        gr.query();
        while (gr.next()) gr.deleteRecord();
        return count(table, query);   // should be 0
    }

    // ---------- find (read-only) ----------
    var testId = findOne('sys_atf_test', 'name=' + TEST_NAME, 'ATF test');
    var polId  = findOne('sys_ui_policy', 'table=' + TABLE + '^short_description=' + POLICY_NAME, 'UI Policy');
    var brId   = findOne('sys_script', 'collection=' + TABLE + '^name=' + BR_NAME, 'Business Rule');

    var stepQ = testId ? 'test=' + testId : null;
    var resQ  = testId ? 'test=' + testId : null;
    var actQ  = polId ? 'ui_policy=' + polId : null;

    if (testId) gs.info(LOG + 'Will delete ATF test "' + TEST_NAME + '" with ' + count('sys_atf_step', stepQ) +
                        ' step(s) and ' + count('sys_atf_test_result', resQ) + ' run result(s)');
    if (polId)  gs.info(LOG + 'Will delete UI Policy "' + POLICY_NAME + '" with ' + count('sys_ui_policy_action', actQ) + ' action(s)');
    if (brId)   gs.info(LOG + 'Will delete Business Rule "' + BR_NAME + '"');

    if (!testId && !polId && !brId) { gs.info(LOG + 'Already reset. Nothing to do.'); return; }
    if (DRY_RUN) { gs.info(LOG + 'DRY RUN: nothing deleted. Set DRY_RUN = false to reset the demo.'); return; }

    // ---------- delete ----------
    var left = 0;
    if (testId) {
        left += deleteAll('sys_atf_step', stepQ);
        left += deleteAll('sys_atf_test_result', resQ);
        left += deleteAll('sys_atf_test', 'sys_id=' + testId);
    }
    if (polId) {
        left += deleteAll('sys_ui_policy_action', actQ);
        left += deleteAll('sys_ui_policy', 'sys_id=' + polId);
    }
    if (brId) left += deleteAll('sys_script', 'sys_id=' + brId);

    if (left) gs.warn(LOG + left + ' record(s) were not deleted. Check them by hand');
    else gs.info(LOG + 'Done: demo reset. No change test, UI Policy or Business Rule on Justification.');
})();
