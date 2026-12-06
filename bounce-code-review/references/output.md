# Report format

## Header

```
# PR Review — <date>
3 groups · 6 PRs (4 requested, 2 mine) · 1 changes · 1 comment · 1 approve · 2 unchanged
```

The requested and mine counts come from `queue.jsonl` and include unchanged and skipped PRs. If mine is above 0, at least one `(mine)` group, Unchanged section or Coverage gaps line must name them.

## One section per group

Groups other people authored come first, then my `(mine)` groups. Within each part, worst verdict first.

Heading: `### <TICKET> — <short description>  <verdict>`. Write the description yourself in about six words, from the diff, not the PR title. Add `(mine)` after the description for groups I authored.

Every group gets a table, even a single PR. Order rows by repo, then PR number.

```
### BOUN-11317 — Cron-driven survey auto-close  💬 comment

| Repo          | PR                              | Author      | Verdict    | Blocking | Nits |
|---------------|---------------------------------|-------------|------------|----------|------|
| cron-api      | [#677](url)                     | @EmadNazzal | 💬 comment | 0        | 1    |
| dashboard-api | [#2062](url) _stacked on #2041_ | @EmadNazzal | 💬 comment | 0        | 3    |
| ts-types      | [#628](url)                     | @EmadNazzal | ✅ approve | 0        | 0    |

**Not reviewed (not requested):** dashboard-api #2041, the stack parent. Context only.

**What it does.** One or two lines in your own words, from the diff.

**Acceptance criteria** (BOUN-11317)
1. ✅ A survey past its close date closes on the next cron run: [`cron-api/src/jobs/close.ts:31`](...)
2. 🟡 Only the survey's team can close it early: the button is hidden for others, but the route doesn't check. See Blocking.
3. ➖ Product has tried it on staging: not in the diff.

**Parent criteria** (BOUN-11290), only those this group touches:
1. ✅ Closed surveys stop taking responses: [`dashboard-api/src/routes/respond.ts:40`](...)

**Blocking**
- [`dashboard-api/src/routes/close.ts:88`](https://github.com/bounceinsights/dashboard-api/blob/<full-head-sha>/src/routes/close.ts#L87-L89): loads the survey by `:id` with no tenant predicate; any logged-in user can close another tenant's survey.

**Nits**
- [`cron-api/src/jobs/close.ts:44`](...): `Promise.all` over every open survey with no concurrency cap.

**Questions**
- Is `closedAt` still read by any external integration?

**Recommendation.** Request changes on #2062; #628 and #677 can merge independently.

**Live check:** worth it. The close flow is new UI, and the tenant finding can be triggered from the browser.
```

**Re-reviewed groups** (new commits since the last review) get one line directly under the table, before **Not reviewed**:

`_Since the review on 2026-10-28: 2 fixed, 1 still open, 1 answered, 1 no longer applies._`

Then a **Resolved since last review** list after the findings, one line each: the old location, what it was, and how it ended (`fixed in abc1234`, or the author's answer in a few words). Omit it when nothing resolved.

Findings tags, at the end of the finding: `_(still open since 2026-10-28)_` for an earlier finding not yet fixed, `_(raised by @login)_` for one already raised on the PR.

- Link each location to GitHub with the **full head SHA** and a line range with one line of context either side.
- End every reviewed group with **Live check:** `worth it` or `not needed`, plus one short reason. Worth it means a user-facing flow changed, or a finding can be triggered from the UI or API. Not needed means config, copy, types, backend-only refactors, or anything the diff and tests already settle. bounce-live-review adds its own `#### Live check` section later.
- Omit empty Blocking / Nits / Questions headings. Mark drafts `_draft_`.
- **Acceptance criteria** keep the ticket's numbering. Statuses: ✅ met (with its anchor), 🟡 partial, ❌ missing, ➖ not in the diff, and for parent criteria ⛔ contradicted. On the ticket's own list, every 🟡 and ❌ points at its finding (`See Blocking.`) or says where it lands (`lands in BOUN-11320`). On the parent list, 🟡 says what this group delivers and what's left, with no finding; ⛔ points at its finding. The list never sets a verdict; the findings do.
- Omit **Parent criteria** when the group touches none of them, and both lists when the ticket has no criteria (say why under Coverage gaps). Unchanged sections copied from before this existed have no lists; that's expected.
- A single PR with no findings: the table, **What it does**, the criteria lists if there are any, and "No findings."
- The **Not reviewed (not requested)** line goes directly under the table and only ever names a PR outside the table, so nobody reads it as "a requested PR was skipped".

## Verdicts: derive them, don't judge them

- **Row**: any blocking → `🔴 changes`; else any nit or question → `💬 comment`; else `✅ approve`. A row with `Blocking 1` and `💬 comment` is a contradiction.
- **Group**: exactly the worst row verdict in its table.
- **Header counts** must add up to the rows. If `changes + comment + approve ≠ reviewed PRs`, recount before writing.

## After the groups

## Unchanged since last review

Each unchanged group's section, copied verbatim from the latest report, in the same order as the groups above (mine last): same heading, table, findings and recommendation. Add one line directly under the heading:

`_No new commits since the review on 2026-10-20._`

Use the `reviewed` date from `state.json`. Don't edit the copied findings; if one looks wrong now, re-review the group instead. Write `None.` when there are none.

The chat answer shows these sections in full too, never as a one-line "no new commits" summary, so I can still see what each group is about.

**Cross-group stack chains**: only when a chain crosses ticket groups:
`admin-v2: #638 → #639 (BOUN-11331) → #640 (BOUN-11332). #640 has a blocking finding, so approving BOUN-11331 doesn't unblock it.`

**Coverage gaps**: always present, even if empty. List:
- `MISSING`, `NO-BASE`, `STUCK`, `BEHIND`, `FETCH-FAILED` lines from `sync-repos.sh`, and what that means for the review.
- Consumers swept only by `gh search code` (default branches, may lag), not by a local grep.
- PRs not reviewed and why (base unresolvable, no readable tree, my stale drafts).
- Groups reviewed without acceptance criteria: no ticket code, `jira` failed, or no criteria heading in the ticket.
- Findings trimmed by the 8-per-PR cap.

## Posting rules (only when I ask after the report)

- Post a review with `gh api repos/bounceinsights/<repo>/pulls/<n>/reviews` using `event: COMMENT`, the head SHA as `commit_id`, and inline `comments` on the right lines. Never `APPROVE` or `REQUEST_CHANGES` unless I say so.
- Use a `suggestion` block when there's a concrete replacement:
  ````
  ```suggestion
  this is my new suggestion
  ```
  ````
- No "Generated by Claude Code" footer, no emojis in comments.
- Prefix nits with "Nit:". Questions are phrased as questions.
- Skip findings tagged `_(raised by @login)_`, and earlier findings already posted. Reply in their existing thread only when there's something new to add.
- Show me the exact comments before posting, since they go out under my name.
