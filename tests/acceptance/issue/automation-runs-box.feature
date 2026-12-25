@setupApplicationTest
@setupHermesFake
#UNCOMMON steps: tests/acceptance/steps/issue/automation-runs-box-steps.js
Feature: Issue | Automation runs box

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And Project has following details
    ---------
    | issue |
    | 5     |
    ---------

  Scenario: The box lists the runs of the issue, newest first, five at a time
    Given The workflow Triage has 7 runs on issue 1 and 1 run on issue 2
    When User navigates to app/project/project_1/issue/1
    Then The Automation runs box lists 5 runs, the newest first
    And The Automation runs box shows the workflow Triage with a status tag
    When User clicks Show more in the Automation runs box
    Then The Automation runs box lists 7 runs, the newest first
    And The Automation runs box has no Show more

  Scenario: The box says so when no automation has run on the issue
    When User navigates to app/project/project_1/issue/1
    Then The Automation runs box is empty

  Scenario: The box shows an error with Try again and the rest of the page works
    Given The runs request fails
    When User navigates to app/project/project_1/issue/1
    Then The Automation runs box shows an error
    And The open issue page shows its subject
    When The runs request works again
    And User clicks Try again in the Automation runs box
    Then The Automation runs box is empty

  Scenario: The box reloads when a run on the issue finishes
    When User navigates to app/project/project_1/issue/1
    Then The Automation runs box is empty
    When The workflow run live-run on issue 1 finished with status completed
    Then The Automation runs box lists 1 runs, the newest first
