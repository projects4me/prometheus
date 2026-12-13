@setupApplicationTest
@widescreen
Feature: Role | create permissions

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And There are 10 roles in system
    And There are 10 projects in system
    And User_1 is logged in
    When User opens the roles page
    And User selects role 2

  Scenario: Create module action permission for issue.create

    When User sets action permission issue.create to 0
    And User saves role permissions
    Then Action permission issue.create is created for role 2 with allowed 0
    And Permission update success message is shown

  Scenario: Create field access permission for issue.subject

    When User opens fields permissions tab
    And User sets field subject access to read
    And User saves role permissions
    Then Field permission issue.subject is created for role 2 with mode read
    And Field issue.subject triples for role 2 are get 1 create 0 update 0
    And Field subject access mode is read
    And Permission update success message is shown

  Scenario: An action permission saved as None shows None after the role is reopened

    When User sets action permission issue.delete to 0
    And User saves role permissions
    Then Permission update success message is shown
    When User reopens role 2
    Then Action permission issue.delete shows None

  Scenario: A field permission saved as None shows None after the role is reopened

    When User opens fields permissions tab
    And User sets field subject access to none
    And User saves role permissions
    Then Permission update success message is shown
    When User reopens role 2
    Then Field subject shows None
    And Field subject access mode is none

  Scenario: Changing 3 permissions sends one bulk call
    Given The bulk calls are counted
    When User sets action permission issue.create to 0
    And User sets action permission issue.delete to 0
    And User sets action permission issue.update to 0
    Then The permissions footer shows "3 unsaved changes"
    When User saves role permissions
    Then The permissions were saved with 1 bulk calls
    And Permission update success message is shown
    And The permissions footer shows "No unsaved changes"
    And The permission buttons are disabled

  Scenario: A refused permission shows its message and the count
    Given Gaia refuses to save permission issue.delete with "Not allowed for this role"
    When User sets action permission issue.create to 0
    And User sets action permission issue.delete to 0
    And User sets action permission issue.update to 0
    And User saves role permissions
    Then The permissions failure message is shown
    And Action permission issue.delete has the message "Not allowed for this role"
    And The permissions footer shows "1 change not saved"
    And Action permission issue.create is created for role 2 with allowed 0

  Scenario: Discard restores the values
    When User sets action permission issue.create to 0
    And User discards the permission changes
    Then Action permission issue.create shows Allow
    And The permissions footer shows "No unsaved changes"

  Scenario: A role without bulk.create still saves through the fallback
    Given Gaia refuses the bulk resource without bulk.create
    When User sets action permission issue.create to 0
    And User saves role permissions
    Then Action permission issue.create is created for role 2 with allowed 0
    And Permission update success message is shown
