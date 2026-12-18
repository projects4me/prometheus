@setupApplicationTest
Feature: Project settings | AI

  Scenario: An admin turns AI on for a project with a workspace agent and sets limits

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 1
    And User_1 has projectai.update permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    When User opens project AI settings for "ALPHA"
    And User toggles project AI on
    And User picks acting agent "Clio"
    And User sets project AI limit "userRequestsPerHour" to "20"
    And User sets project AI limit "projectRequestsPerHour" to "100"
    And User sets project AI limit "userBudgetUsd" to "5.5"
    And User sets project AI limit "projectBudgetUsd" to "50"
    And User saves project AI settings
    Then Project "ALPHA" has stored AI enabled with agent "Clio"
    And Project "ALPHA" has stored AI limits "20" "100" "5.5" "50"

  Scenario: An admin updates existing AI settings and clears a limit to no limit

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.update permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    And Project "ALPHA" has AI settings enabled with agent "Clio" and limits "20" "100" "5.5" "50"
    When User opens project AI settings for "ALPHA"
    And User clears project AI limit "userRequestsPerHour"
    And User sets project AI limit "projectBudgetUsd" to "75"
    And User saves project AI settings
    Then Project "ALPHA" has stored AI limits "empty" "100" "5.5" "75"

  Scenario: Turning AI off succeeds even when the saved acting agent is outside the workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.update permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Project AI workspace "OTHER" exists
    And Workspace "OTHER" has inactive agent "Retired Clio"
    And Project "ALPHA" has AI settings enabled with agent "Retired Clio" and limits "empty" "empty" "empty" "empty"
    When User opens project AI settings for "ALPHA"
    Then Project AI acting agent picker displays "Retired Clio"
    When User toggles project AI off
    And User saves project AI settings
    Then Project "ALPHA" has stored AI disabled

  Scenario: Gaia refusals for a non-delegable or inactive agent show inline and focus the agent control

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has non-delegable active agent "Local Bot"
    And Workspace "ENG" has inactive agent "Sleeping Bot"
    When User opens project AI settings for "ALPHA"
    And User toggles project AI on
    And User picks acting agent "Local Bot"
    And User saves project AI settings
    Then Project AI field "agentId" shows error containing "not delegable"
    And Project AI field "agentId" control is focused
    When User picks acting agent "Sleeping Bot"
    And User saves project AI settings
    Then Project AI field "agentId" shows error containing "not live"

  Scenario: A refused update on an existing record rolls back the record while keeping the draft

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.update permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    And Workspace "ENG" has inactive agent "Sleeping Bot"
    And Project "ALPHA" has AI settings enabled with agent "Clio" and limits "20" "empty" "empty" "empty"
    When User opens project AI settings for "ALPHA"
    And User picks acting agent "Sleeping Bot"
    And User saves project AI settings
    Then Project AI field "agentId" shows error containing "not live"
    And Project "ALPHA" has stored AI enabled with agent "Clio"
    And Project AI acting agent picker displays "Sleeping Bot"
    When User picks acting agent "Clio"
    And User sets project AI limit "userRequestsPerHour" to "30"
    And User saves project AI settings
    Then Project "ALPHA" has stored AI limits "30" "empty" "empty" "empty"

  Scenario: An unmapped server error shows the form error callout and unloads the unsaved record

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    And Creating project AI fails once with 409 conflict
    When User opens project AI settings for "ALPHA"
    And User toggles project AI on
    And User picks acting agent "Clio"
    And User saves project AI settings
    Then Project AI settings show form error containing "already exists"
    When User saves project AI settings
    Then Project "ALPHA" has stored AI enabled with agent "Clio"

  Scenario: Non-numeric limits show inline errors, focus the first invalid input, and do not save

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    When User opens project AI settings for "ALPHA"
    And User toggles project AI on
    And User picks acting agent "Clio"
    And User sets project AI limit "userRequestsPerHour" to "abc"
    And User sets project AI limit "projectBudgetUsd" to "-10"
    And User saves project AI settings
    Then Project AI field "userRequestsPerHour" shows error containing "whole number"
    And Project AI field "projectBudgetUsd" shows error containing "number"
    And Project AI field "userRequestsPerHour" control is focused

  Scenario: Visiting project settings index redirects to the AI section

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    When User opens project settings index for "ALPHA"
    Then User is on project AI settings for "ALPHA"

  Scenario: A read-only user sees the current AI settings in read-only mode

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 0
    And User_1 has projectai.update permission set to 0
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    And Project "ALPHA" has AI settings enabled with agent "Clio" and limits "15" "empty" "empty" "empty"
    When User opens project AI settings for "ALPHA"
    Then Project AI settings show the read-only notice

  Scenario: A user without projectai.get is sent to access denied

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 0
    And Project AI workspace "ENG" has project "ALPHA"
    When User opens project AI settings for "ALPHA"
    Then User is on access denied page

  Scenario: A load failure shows the error state and Retry reloads the form

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has projectai.get permission set to 1
    And User_1 has projectai.create permission set to 1
    And Project AI workspace "ENG" has project "ALPHA"
    And Workspace "ENG" has delegable active agent "Clio"
    And Loading project AI fails once
    When User opens project AI settings for "ALPHA"
    Then Project AI settings show the load error state
    When User retries loading project AI settings
    Then Project AI settings form is ready
