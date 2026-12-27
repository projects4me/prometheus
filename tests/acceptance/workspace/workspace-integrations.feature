@setupApplicationTest
Feature: Workspace | Integrations

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in

  Scenario: The tab lists the connections of the workspace with their health

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has connections in each status, and another workspace has one
    When User navigates to app/workspace/ENG/settings/integrations
    Then The Integrations tab is listed
    And The connections show 4 rows
    And The connections show the connector name "GitHub" and the unknown connector key "jira"
    And The connections show a health badge for each of active, needs_attention, paused and disabled
    And The connections show an open circuit with a failure streak of 5

  Scenario: No connections shows the empty state

    Given Workspace ENG exists with 0 projects
    When User navigates to app/workspace/ENG/settings/integrations
    Then The connections show the empty state

  Scenario: A failing list shows the error and a retry

    Given Workspace ENG exists with 0 projects
    And Gaia fails to list the connections
    When User navigates to app/workspace/ENG/settings/integrations
    Then The connections show an error with Try again

  Scenario: Without integrationconnection access the tab is hidden

    Given Workspace ENG exists with 0 projects
    And User_1 has integrationconnection.get permission set to 0
    When User navigates to app/workspace/ENG
    Then The Integrations tab is not listed
