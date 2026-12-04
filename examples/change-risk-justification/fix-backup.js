/**
 * fix-backup.js: ServiceNow background script (Scripts - Background, scope: global)
 *
 * BACKUP for the demo. Builds the fix for STRY-SAMPLE-003 if building it by hand goes wrong:
 *   1. UI Policy  "Change - High risk Normal requires Justification"
 *        table change_request, condition type=normal ^ risk=2, on load, reverse if false
 *        action: justification Mandatory = true
 *   2. Business Rule "Block High risk change w/o Justification"
 *        before insert + update, condition type=normal ^ risk=2 ^ justification is empty
 *        shows an error and aborts the save
 *
 * SAFETY
 *   - DRY_RUN = true (default) only checks what exists and prints the plan. Nothing is written.
 *   - Stops if a UI Policy or Business Rule with these names already exists (for example a
 *     half-finished one from the live build). Delete or finish that one first.
 *   - Everything is read back after it is written.
 */

var DRY_RUN = true;

var TABLE = 'change_request';
var CONDITION = 'type=normal^risk=2^EQ';
var POLICY_NAME = 'Change - High risk Normal requires Justification';
var BR_NAME = 'Block High risk change w/o Justification';   // BR names max 40 characters
var BR_SCRIPT = [
    '(function executeRule(current, previous /*null when async*/) {',
    "    gs.addErrorMessage('Justification is required for a Normal change with High risk.');",
    '    current.setAbortAction(true);',
    '})(current, previous);'
].join('\n');

(function () {
    var LOG = '[fix-backup] ';
    function stop(msg) { gs.error(LOG + 'STOPPED: ' + msg); throw new Error(msg); }

    var exPol = new GlideRecord('sys_ui_policy');
    exPol.addQuery('table', TABLE);
    exPol.addQuery('short_description', POLICY_NAME);
    exPol.query();
    if (exPol.hasNext()) stop('UI Policy "' + POLICY_NAME + '" already exists. Nothing changed');

    var exBr = new GlideRecord('sys_script');
    exBr.addQuery('collection', TABLE);
    exBr.addQuery('name', BR_NAME);
    exBr.query();
    if (exBr.hasNext()) stop('Business Rule "' + BR_NAME + '" already exists. Nothing changed');

    gs.info(LOG + 'Will create UI Policy "' + POLICY_NAME + '" on ' + TABLE + ' when ' + CONDITION +
            ', with action justification Mandatory = true');
    gs.info(LOG + 'Will create Business Rule "' + BR_NAME + '" (before insert/update) when ' +
            CONDITION.replace('^EQ', '') + '^justificationISEMPTY');
    if (DRY_RUN) { gs.info(LOG + 'DRY RUN: nothing written. Set DRY_RUN = false to build the fix.'); return; }

    // 1. UI Policy
    var pol = new GlideRecord('sys_ui_policy');
    pol.initialize();
    pol.setValue('table', TABLE);
    pol.setValue('short_description', POLICY_NAME);
    pol.setValue('conditions', CONDITION);
    pol.setValue('on_load', true);
    pol.setValue('reverse_if_false', true);
    pol.setValue('global', true);
    pol.setValue('active', true);
    pol.setValue('order', 100);
    var polId = pol.insert();
    if (!polId) stop('UI Policy insert failed');

    // 1b. its action
    var a = new GlideRecord('sys_ui_policy_action');
    a.initialize();
    a.setValue('ui_policy', polId);
    a.setValue('table', TABLE);
    a.setValue('field', 'justification');
    a.setValue('mandatory', 'true');
    a.setValue('visible', 'ignore');
    a.setValue('disabled', 'ignore');
    var actId = a.insert();
    var chkA = new GlideRecord('sys_ui_policy_action');
    if (!actId || !chkA.get(actId) || chkA.getValue('ui_policy') !== polId) stop('UI Policy Action not created or not linked');

    // 2. Business Rule
    var br = new GlideRecord('sys_script');
    br.initialize();
    br.setValue('name', BR_NAME);
    br.setValue('collection', TABLE);
    br.setValue('when', 'before');
    br.setValue('order', 100);
    br.setValue('action_insert', true);
    br.setValue('action_update', true);
    br.setValue('advanced', true);
    br.setValue('filter_condition', 'type=normal^risk=2^justificationISEMPTY^EQ');
    br.setValue('script', BR_SCRIPT);
    br.setValue('active', true);
    var brId = br.insert();
    var chkB = new GlideRecord('sys_script');
    if (!brId || !chkB.get(brId)) stop('Business Rule insert failed');

    gs.info(LOG + 'Done. UI Policy ' + polId + ' with action ' + actId + ' (justification mandatory); ' +
            'Business Rule ' + brId + ' "' + chkB.getValue('name') + '" active=' + chkB.getValue('active'));
})();
