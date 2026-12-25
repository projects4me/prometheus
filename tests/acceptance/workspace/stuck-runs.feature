@setupApplicationTest
Feature: Workspace | Stuck runs

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in

  Scenario: The tab lists the failed runs of the workspace and opens a run

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has 3 failed and 2 overdue runs, and another workspace has one failed run
    When User navigates to app/workspace/ENG/runs
    Then The stuck runs tab is listed
    And The stuck runs show 3 rows
    When User opens the first stuck run
    Then User should be in app/workflow/1/run/1 page

  Scenario: The overdue view is in the URL and shows the deadline

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has 3 failed and 2 overdue runs, and another workspace has one failed run
    When User navigates to app/workspace/ENG/runs?view=overdue
    Then The stuck runs show 2 rows
    And The stuck runs show a deadline on every row

  Scenario: Nothing stuck shows the empty state

    Given Workspace ENG exists with 0 projects
    When User navigates to app/workspace/ENG/runs
    Then The stuck runs show the empty state

  Scenario: A failing list shows the error and a retry

    Given Workspace ENG exists with 0 projects
    And Gaia fails to list the stuck runs
    When User navigates to app/workspace/ENG/runs
    Then The stuck runs show an error with Try again
