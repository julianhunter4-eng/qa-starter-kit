#!/usr/bin/env bash
# ci/sn.sh: a thin wrapper around ServiceNow's CI/CD API (sn_cicd).
#   bash ci/sn.sh apply <branch>       load a branch into the app on SN_INSTANCE
#   bash ci/sn.sh test [minutes]       run SUITE_SYS_ID, fail if any test fails
#   bash ci/sn.sh publish <version>    publish APP_SCOPE to the company app repo
#   bash ci/sn.sh install <version>    install that version on SN_INSTANCE
#   bash ci/sn.sh rollback <version>   roll the app back to an earlier version
#   bash ci/sn.sh scan <scan_suite_sys_id> <app_sys_id>   run an Instance Scan suite
# Needs env: SN_INSTANCE, SN_USER, SN_PASSWORD, APP_SCOPE (and SUITE_SYS_ID for test).
set -euo pipefail
shopt -s inherit_errexit

# SN_INSTANCE may be a host (x.service-now.com) or a full URL (https://x.service-now.com).
BASE="https://${SN_INSTANCE#https://}"
BASE="${BASE%/}/api/sn_cicd"

api() {   # api METHOD PATH [JSON_BODY]: prints the response, fails on HTTP errors
  local extra=()
  if [[ -n "${3:-}" ]]; then extra=(-H "Content-Type: application/json" -d "$3"); fi
  curl -sS --fail-with-body --max-time 60 \
    -u "${SN_USER}:${SN_PASSWORD}" -H "Accept: application/json" \
    "${extra[@]}" -X "$1" "${BASE}$2"
}

enc() { jq -rn --arg v "$1" '$v|@uri'; }

start() {   # start METHOD PATH [BODY]: makes the call, prints its progress id
  local id
  id=$(api "$@" | jq -r '.result.links.progress.id // empty')
  if [[ -z "$id" ]]; then echo "::error::No progress id from $2" >&2; exit 1; fi
  echo "$id"
}

wait_for() {   # wait_for PROGRESS_ID MINUTES: prints the final progress JSON
  local id="$1" mins="$2" r s
  local limit=$(( $(date +%s) + mins * 60 ))
  while true; do
    r=$(api GET "/progress/${id}")
    s=$(jq -r '.result.status' <<<"$r")
    echo "  $(jq -r '.result.status_label' <<<"$r") $(jq -r '.result.percent_complete // 0' <<<"$r")%" >&2
    case "$s" in 2|3|4) echo "$r"; return 0 ;; esac
    if (( $(date +%s) > limit )); then
      echo "::error::Still running after ${mins} min. UI tests need a client test runner on the instance." >&2
      return 1
    fi
    sleep 15
  done
}

must_succeed() {   # must_succeed STEP PROGRESS_JSON
  if [[ "$(jq -r '.result.status' <<<"$2")" != "2" ]]; then
    echo "::error::$1 $(jq -r '.result.status_label' <<<"$2"): $(jq -r '.result.status_message // .result.error // "no detail"' <<<"$2")" >&2
    exit 1
  fi
}

case "${1:-}" in
  apply)
    branch="${2:?branch name needed}"
    echo "Loading branch ${branch} into ${APP_SCOPE}" >&2
    id=$(start POST "/sc/apply_changes?app_scope=${APP_SCOPE}&branch_name=$(enc "$branch")")
    p=$(wait_for "$id" 15)
    must_succeed "apply_changes" "$p"
    ;;
  test)
    id=$(start POST "/testsuite/run?test_suite_sys_id=${SUITE_SYS_ID}")
    p=$(wait_for "$id" "${2:-40}")
    rid=$(jq -r '.result.links.results.id // empty' <<<"$p")
    if [[ -z "$rid" ]]; then
      echo "::error::Suite ended without results: $(jq -r '.result.status_message // "no detail"' <<<"$p")" >&2
      exit 1
    fi
    res=$(api GET "/testsuite/results/${rid}")
    read -r ok bad err skip < <(jq -r '.result | [.rolledup_test_success_count, .rolledup_test_failure_count,
      .rolledup_test_error_count, .rolledup_test_skip_count] | map(. // 0 | tonumber) | @tsv' <<<"$res")
    line="$(jq -r '.result.test_suite_name' <<<"$res"): ${ok} passed, ${bad} failed, ${err} errors, ${skip} skipped"
    echo "$line"
    if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then echo "ATF: ${line}" >> "$GITHUB_STEP_SUMMARY"; fi
    if (( ok + bad + err + skip == 0 )); then
      echo "::error::The suite ran no tests. Check SUITE_SYS_ID and that its tests are active." >&2
      exit 1
    fi
    if (( bad + err > 0 )); then
      echo "::error::$(( bad + err )) ATF test(s) failed. Open the suite result on the instance for the failing step." >&2
      exit 1
    fi
    ;;
  publish|install|rollback)
    version="${2:?version needed}"
    path="/app_repo/$1?scope=${APP_SCOPE}&version=$(enc "$version")"
    if [[ "$1" == publish ]]; then path+="&dev_notes=$(enc "CI build ${version}")"; fi
    id=$(start POST "$path")
    p=$(wait_for "$id" 30)
    must_succeed "$1 ${version}" "$p"
    echo "$1 ${version}: done"
    ;;
  scan)
    body=$(jq -cn --arg a "${3:?app sys_id needed}" '{app_scope_sys_ids: [$a]}')
    id=$(start POST "/instance_scan/suite_scan/${2:?scan suite sys_id needed}/scoped_apps" "$body")
    p=$(wait_for "$id" 30)
    must_succeed "Instance Scan" "$p"
    echo "Scan finished. Review its findings on the instance before approving production."
    ;;
  *)
    echo "Usage: sn.sh apply <branch> | test [minutes] | publish|install|rollback <version> | scan <suite> <app>" >&2
    exit 2
    ;;
esac
