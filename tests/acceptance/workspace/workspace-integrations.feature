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

  Scenario: A connection is created and its webhook URL is shown once

    Given Workspace ENG exists with 0 projects
    And The catalog lists the GitHub connector
    When User navigates to app/workspace/ENG/settings/integrations
    And User opens the New connection modal
    Then The connector catalog shows 1 cards
    When User chooses the github connector
    Then The form shows the field name marked required
    And The secret field credentials.privateKey is masked
    When User fills name with Main GitHub
    And User fills config.appId with 4242
    And User fills credentials.privateKey with pem-secret
    And User creates the connection
    Then The webhook URL is shown once with a warning

  Scenario: A connector without triggers closes the modal after the create

    Given Workspace ENG exists with 0 projects
    And The catalog lists the Webhookless connector without triggers
    When User navigates to app/workspace/ENG/settings/integrations
    And User opens the New connection modal
    And User chooses the mail connector
    And User creates the connection
    Then The New connection modal is closed
    And The connections show 1 rows

  Scenario: A missing required field shows its message under the field

    Given Workspace ENG exists with 0 projects
    And The catalog lists the GitHub connector
    When User navigates to app/workspace/ENG/settings/integrations
    And User opens the New connection modal
    And User chooses the github connector
    And User fills credentials.privateKey with pem-secret
    And User creates the connection
    Then The config.appId field shows the message "This field is required"

  Scenario: A failed save keeps the form and what was typed

    Given Workspace ENG exists with 0 projects
    And The catalog lists the GitHub connector
    And Gaia refuses to create a connection
    When User navigates to app/workspace/ENG/settings/integrations
    And User opens the New connection modal
    And User chooses the github connector
    And User fills name with Kept name
    And User fills config.appId with 4242
    And User fills credentials.privateKey with pem-secret
    And User creates the connection
    Then The form is still shown with name set to "Kept name" and an error

  Scenario: The connection page shows details, health and the service user

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a disabled connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    Then The connection page shows Main GitHub with the status disabled
    And The Details show the name "Main GitHub"
    And The Details show the config field appId as "4242"
    And The Details show the secret privateKey as set and no secret value
    And The Health box shows the failure streak 5 and the circuit half-open
    And The service user Service Bot is shown

  Scenario: Editing keeps a secret that is left empty

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a active connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User edits the connection
    And User fills name with Renamed GitHub
    And User saves the connection
    Then The Details show the name "Renamed GitHub"
    And The Details show the secret privateKey as set and no secret value
    And The connection in Gaia has the name "Renamed GitHub" and the secret still set

  Scenario: The edit form shows the stored config that Gaia sends as text

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a active connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User edits the connection
    Then The edit form shows the config field appId as "4242"
    And The edit form secret privateKey is empty

  Scenario: A failed save rolls back and keeps the form

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a active connection with a GitHub connector
    And Gaia refuses to save the connection
    When User navigates to app/workspace/ENG/connection/1
    And User edits the connection
    And User fills name with Lost name
    And User saves the connection
    Then The edit form is still shown with an error
    And The connection in Gaia has the name "Main GitHub" and the secret still set

  Scenario: Pause and activate change the status

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a active connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User opens the status action paused
    Then The connection page shows Main GitHub with the status paused
    And The connection in Gaia has the status paused
    When User opens the status action active
    Then The connection page shows Main GitHub with the status active

  Scenario: Disable asks for a confirmation

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a needs_attention connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User opens the status action disabled
    And User confirms the dialog
    Then The connection page shows Main GitHub with the status disabled
    And The connection in Gaia has the status disabled

  Scenario: Gaia refuses to activate a disabled connection until a test passed

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a disabled connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User opens the status action active
    Then An error toast says "run a passing test"
    And The connection page shows Main GitHub with the status disabled

  Scenario: Rotating the webhook secret shows the new URL once

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a active connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User rotates the webhook secret
    And User confirms the dialog
    Then The webhook box shows a rotated URL once
    And The webhook URL is gone after reloading the page

  Scenario: Deleting a connection needs its name and returns to the Integrations tab

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has a paused connection with a GitHub connector
    When User navigates to app/workspace/ENG/connection/1
    And User deletes the connection typing its name "Main GitHub"
    Then The connection is gone from Gaia
    And The Integrations tab shows 0 rows
