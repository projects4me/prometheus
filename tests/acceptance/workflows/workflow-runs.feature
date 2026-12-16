@setupApplicationTest
Feature: Workflows | runs and dry run on the editor

  Scenario: A stored run is drawn on the flow with its steps

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And The workflow 1 has a run that took the issue.created step
    When User opens app/workflow/1
    And User clicks Runs on the workflow editor
    And User picks the first run in the list
    Then The canvas marks the step issue.created as ran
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
