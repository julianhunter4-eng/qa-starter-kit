# ATF Builder API

**Why:** the REST Table API can't write ATF step inputs (`sys_variable_value`, ACL 403) or `sys_ui_policy_action.ui_policy` (ACL role "nobody"). This admin-only Scripted REST API does both server-side, so an agent can build tests over REST instead of asking you to paste background scripts.

**Files:** `ATFBuilder.js` (Script Include, global, not client callable) and `resources.js` (three resource scripts).

## Set up (in an update set named "ATF Builder API")

1. Create Script Include `ATFBuilder` from `ATFBuilder.js`.
2. Create Scripted REST API "ATF Builder", API ID `atf_builder`. The base path becomes `/api/<namespace>/atf_builder`, where the namespace is the instance's company code.
3. Add three POST resources, each requiring authentication, with the scripts from `resources.js`: `/step_input`, `/ui_policy_action`, `/test`.
4. Optional: system property `x_atf_builder.test_name_prefix` to the team's test prefix. It only creates or changes tests whose names start with it.

## Guard rails

Admin only (no new privilege: admins can already do this with background scripts); three fixed operations; nothing runs code from a request; every write is read back and returned. Ask before installing it on any shared instance.
