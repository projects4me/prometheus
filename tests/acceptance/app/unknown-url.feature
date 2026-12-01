@setupApplicationTest
Feature: App | Unknown URLs

  Scenario: An unknown /app path shows the Not found page inside the shell
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    When User navigates to app/this-page-does-not-exist
    Then The not found page is shown
    And The module list is not shown
