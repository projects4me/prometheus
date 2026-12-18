@setupApplicationTest
Feature: Workspaces | create and edit

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in

  Scenario: User creates a workspace from the list dialog

    When User navigates to app/workspace
    And User opens the New workspace dialog
    And User fills the workspace form with name "Engineering", code "ENG" and description "All engineers"
    And User submits the New workspace dialog
    Then The modal is closed
    And User should be in app/workspace/ENG page
    And Workspace "Engineering" with code "ENG" is stored

  Scenario: User edits a workspace

    Given Workspace "Engineering" with code "ENG" exists
    When User navigates to app/workspace/ENG/settings/delete
    And User fills the workspace form with name "Platform", code "ENG" and description "Platform team"
    And User clicks on the workspace save button
    Then Workspace "Platform" with code "ENG" is stored

  Scenario: Editing a workspace reports a duplicate code and keeps the input

    Given Workspace "Engineering" with code "ENG" exists
    And Workspace "Platform" with code "PLT" exists
    When User navigates to app/workspace/ENG/settings/delete
    And User fills the workspace form with name "Engineering", code "PLT" and description "Kept"
    And User clicks on the workspace save button
    Then The short code field shows the error "The short code is already in use"
    And The workspace form keeps name "Engineering" and code "PLT"

  Scenario: Short code is required

    When User navigates to app/workspace
    And User opens the New workspace dialog
    And User fills the workspace form with name "Engineering" and no code
    And User submits the New workspace dialog
    Then The New workspace dialog stays open

  Scenario: Gaia reports a duplicate code and the input is kept

    Given Workspace "Engineering" with code "ENG" exists
    When User navigates to app/workspace
    And User opens the New workspace dialog
    And User fills the workspace form with name "Other", code "ENG" and description "Kept"
    And User submits the New workspace dialog
    Then The New workspace dialog shows the error "The short code is already in use"
    And The workspace form keeps name "Other" and code "ENG"

  Scenario: User cancels

    When User navigates to app/workspace
    And User opens the New workspace dialog
    And User clicks on the workspace cancel button
    Then The modal is closed
    And User should be in app/workspace page

  Scenario: New workspace button is hidden without workspace.create

    Given User_1 has workspace.create permission set to 0
    When User navigates to app/workspace
    Then The New workspace button is hidden
