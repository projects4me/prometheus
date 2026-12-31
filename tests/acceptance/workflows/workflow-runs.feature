@setupApplicationTest
Feature: Workflows | runs and dry run on the editor

  Scenario: A run opens on its own page with its steps

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run that took the issue.created step
    When User opens app/workflow/1
    And User clicks Runs on the workflow editor
    And User picks the first run in the list
    Then The run page is open
    And The run shows 1 step

  Scenario: A dry run draws the path it took

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User clicks Dry run on the workflow editor
    And User dry runs the workflow for the record 5
    Then The canvas marks the step issue.created as ran
    And The dry run trace shows 1 step

  Scenario: A dry run shows the request, the egress and the cost of a connector step

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a connector step after the trigger
    When User opens app/workflow/1
    And User clicks Dry run on the workflow editor
    And User dry runs the workflow for the record 5
    Then The dry run trace shows 2 step
    And The dry run shows the request of the connector step
    And The dry run egress lists 1 request

  Scenario: A dry run without connector steps shows an empty egress

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User clicks Dry run on the workflow editor
    And User dry runs the workflow for the record 5
    Then The dry run egress is empty

  Scenario: A dry run of a Milestone completed workflow picks a milestone

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Release starts with a milestone.completed trigger
    And There is a milestone named Sprint 1
    When User opens app/workflow/1
    And User clicks Dry run on the workflow editor
    And User dry runs the workflow for the milestone Sprint 1
    Then The dry run was posted for the milestone Sprint 1
    And The canvas marks the step milestone.completed as ran

  Scenario: The dry run panel stays enabled on a saved workflow and starts on the draft

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User clicks Dry run on the workflow editor
    Then The dry run source is Draft

  Scenario: Branches of a run show side by side

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run that split into two branches
    When User opens app/workflow/1
    And User clicks Runs on the workflow editor
    And User picks the first run in the list
    Then The run shows 2 branches side by side
    And The run status shows Completed

  Scenario: A failed run is retried from its failed step

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a failed run whose step ran 2 times
    When User opens app/workflow/1
    And User clicks Runs on the workflow editor
    And User picks the first run in the list
    Then The failed step shows the error class Can't be retried
    And The step shows 2 attempts
    When User retries the run from the failed step
    Then The step shows 3 attempts
    And The run status shows Completed
    And The run offers no retry

  Scenario: A running run is cancelled after the user confirms

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a running run with trace 4bf92f3577b34da6a3ce929d0e0e4736 pinned to version 3
    When User opens the run page of the workflow 1
    Then The run offers a cancel
    And The correlation id is 4bf92f3577b34da6a3ce929d0e0e4736
    And The run version links to version 3
    When User cancels the run
    Then The run status shows Cancelled
    And The run offers no cancel

  Scenario: Operators open the trace of a run in Grafana

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a running run with trace 4bf92f3577b34da6a3ce929d0e0e4736 pinned to version 3
    When User opens the run page of the workflow 1
    Then The run offers to open its trace in Grafana

  Scenario: Users who may not read jobs get no trace link

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has job.get permission set to 0
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a running run with trace 4bf92f3577b34da6a3ce929d0e0e4736 pinned to version 3
    When User opens the run page of the workflow 1
    Then The correlation id is 4bf92f3577b34da6a3ce929d0e0e4736
    And The run does not offer to open its trace

  Scenario: A finished run has no cancel and a run without a trace shows a dash

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run that took the issue.created step
    When User opens the run page of the workflow 1
    Then The run offers no cancel
    And The run has no correlation id
    And The run does not offer to open its trace

  Scenario: A run of another workflow is not found

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run that took the issue.created step
    And There is another workflow named Other
    When User opens the run page of the workflow 1 under the other workflow
    Then The run is not found

  Scenario: The runs list shows every run of the workflow, newest first

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 2 completed, 1 failed, 1 running
    When User opens app/workflow/1/runs
    Then The runs list shows 4 runs

  Scenario: The status filter narrows the list and is kept in the URL

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 2 completed, 1 failed, 1 running
    When User opens app/workflow/1/runs
    And User filters the runs by Failed
    Then The runs list shows 1 runs
    And The runs URL has the status failed
    When User filters the runs by Active
    Then The runs list shows 1 runs

  Scenario: An unknown status in the URL shows all runs

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 2 completed, 1 failed, 1 running
    When User opens app/workflow/1/runs?status=bogus
    Then The runs list shows 4 runs

  Scenario: A filter without runs offers to show all runs

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 2 completed
    When User opens app/workflow/1/runs?status=failed
    Then The runs list is empty for the filter
    When User shows all runs
    Then The runs list shows 2 runs

  Scenario: A workflow that never ran shows the empty state

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1/runs
    Then The runs list is empty

  Scenario: The editor's runs box links to the full list

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 1 completed
    When User opens app/workflow/1
    And User clicks Runs on the workflow editor
    And User clicks View all runs
    Then The runs list shows 1 runs

  Scenario: The child runs of one run are listed on their own

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has runs: 2 completed
    And The first run of the workflow 1 has 2 child runs
    When User opens app/workflow/1/runs?parent=1
    Then The runs list shows 2 runs
    And The runs list names the parent run

  Scenario: A finished run is replayed after the user confirms

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a completed run
    When User opens the run page of the workflow 1
    Then The run offers a replay
    When User replays the run
    Then The run page shows a replay of the first run

  Scenario: A running run offers no replay

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a running run with trace 4bf92f3577b34da6a3ce929d0e0e4736 pinned to version 3
    When User opens the run page of the workflow 1
    Then The run offers no replay

  Scenario: A refused replay shows Gaia's reason in the dialog

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a completed run
    And The workflow 1 is disabled
    When User opens the run page of the workflow 1
    And User replays the run
    Then The replay is refused with the reason The workflow is disabled

  Scenario: The trigger data of a run is collapsed and opens on demand

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run with trigger inputs {"event":{"issue":{"key":"AGA-12"}}} as object
    When User opens the run page of the workflow 1
    Then The trigger data is collapsed
    When User toggles the trigger data
    Then The trigger data shows AGA-12

  Scenario: Trigger data sent as JSON text renders the same

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run with trigger inputs {"event":{"issue":{"key":"AGA-12"}}} as text
    When User opens the run page of the workflow 1
    And User toggles the trigger data
    Then The trigger data shows AGA-12

  Scenario: A switch that took default shows what it compared

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run whose switch took default
    When User opens the run page of the workflow 1
    And User toggles the first step of the run
    Then The step shows that event.issue.project was Gaia but expected Prometheus and did not hold
