@setupApplicationTest
Feature: App | Route-derived page class

  Scenario: The page root carries the page class of the current route and updates on every transition
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And There are 10 projects in system
    And User_4 selects Project 1
    When User navigates to app
    Then The page root should have the class "page-index"
    When User navigates to app/project/project_1/issue
    Then The page root should have the class "page-project-issue-index"
    And The page root should not have the class "page-index"
    And The page root should have the default width
    When User navigates to app/user/management
    Then The page root should have the class "page-user-management"
    And The page root should not have the class "page-project-issue-index"
