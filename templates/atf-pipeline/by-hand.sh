# Try each call from a terminal first (needs curl and jq; on a Mac: brew install jq).
# Replace the YOUR_ values. The password is read silently, never typed into history.
SN="https://YOUR_INSTANCE.service-now.com/api/sn_cicd"
SN_USER="YOUR_CI_USER"
printf "Password: "; read -rs SN_PASSWORD; echo

# 1. Load a branch into the app. Note the progress id in the answer.
curl -s -u "$SN_USER:$SN_PASSWORD" -X POST \
  "$SN/sc/apply_changes?app_scope=x_YOUR_SCOPE&branch_name=YOUR_BRANCH" | jq '.result.links.progress'

# 2. Check progress: 0 pending, 1 running, 2 successful, 3 failed, 4 canceled.
curl -s -u "$SN_USER:$SN_PASSWORD" "$SN/progress/PROGRESS_ID" \
  | jq '.result | {status, status_label, percent_complete}'

# 3. Run the suite. It answers with a new progress id; check it as in step 2.
curl -s -u "$SN_USER:$SN_PASSWORD" -X POST \
  "$SN/testsuite/run?test_suite_sys_id=YOUR_SUITE_SYS_ID" | jq '.result.links.progress'

# 4. When progress shows 2, take links.results.id from it and read the counts.
curl -s -u "$SN_USER:$SN_PASSWORD" "$SN/progress/PROGRESS_ID" | jq '.result.links.results.id'
curl -s -u "$SN_USER:$SN_PASSWORD" "$SN/testsuite/results/RESULTS_ID" \
  | jq '.result | {test_suite_status, rolledup_test_success_count,
                   rolledup_test_failure_count, rolledup_test_error_count}'
