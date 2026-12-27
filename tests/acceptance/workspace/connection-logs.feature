@setupApplicationTest
Feature: Workspace | Connection | Deliveries and Inbox

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in

  Scenario: Deliveries lists the calls of the connection, newest first, and opens a row

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has 3 deliveries, 1 failed, and another connection has one
    When User navigates to app/workspace/ENG/connection/1/deliveries
    Then The deliveries show 3 rows
    And The newest delivery is first
    And The failed delivery shows the error class "timeout"
    When User opens the first delivery
    Then The first delivery shows its response excerpt

  Scenario: The outcome filter is in the URL

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has 3 deliveries, 1 failed, and another connection has one
    When User navigates to app/workspace/ENG/connection/1/deliveries
    And User picks the failed deliveries
    Then The deliveries show 1 rows
    And The URL contains "outcome=failed"
    When User navigates to app/workspace/ENG/connection/1/deliveries?outcome=ok
    Then The deliveries show 2 rows

  Scenario: A delivery of a workflow step links to its run

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has a delivery made by a workflow step
    When User navigates to app/workspace/ENG/connection/1/deliveries
    Then The delivery links to its run
    When User opens the run of the delivery
    Then User should be in app/workflow/1/run/1 page

  Scenario: No deliveries shows the empty state

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has no deliveries
    When User navigates to app/workspace/ENG/connection/1/deliveries
    Then The deliveries show the empty state

  Scenario: A failing list shows the error and a retry

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has no deliveries
    And Gaia fails to list the deliveries
    When User navigates to app/workspace/ENG/connection/1/deliveries
    Then The deliveries show an error with Try again

  Scenario: The tabs open the Deliveries and Inbox pages

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has no deliveries
    When User navigates to app/workspace/ENG/connection/1
    And User opens the connection tab deliveries
    Then The URL contains "/connection/1/deliveries"
    When User opens the connection tab inbox
    Then The URL contains "/connection/1/inbox"

  Scenario: Inbox lists the webhooks received and filters by status

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has 3 webhooks, 1 processed
    When User navigates to app/workspace/ENG/connection/1/inbox
    Then The inbox shows 3 rows
    When User picks the processed webhooks
    Then The inbox shows 1 rows
    And The URL contains "status=processed"

  Scenario: No webhooks shows the empty state

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has 0 webhooks, 0 processed
    When User navigates to app/workspace/ENG/connection/1/inbox
    Then The inbox shows the empty state

  Scenario: A failing inbox shows the error and a retry

    Given Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG has 0 webhooks, 0 processed
    And Gaia fails to list the inbox
    When User navigates to app/workspace/ENG/connection/1/inbox
    Then The inbox shows an error with Try again
