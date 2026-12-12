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
