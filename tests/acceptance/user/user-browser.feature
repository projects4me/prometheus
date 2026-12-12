@setupApplicationTest
@widescreen
Feature: User | user browser

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The users in the browser are
    ------------------------------------------------------------
    | name           | email              | accountStatus |
    | Aaron Archer   | aaron@example.com  | active        |
    | Beth Baker     | beth@example.com   | invited       |
    | Carl Cooper    | carl@example.com   | inactive      |
    ------------------------------------------------------------

  Scenario: Landing on the users opens the first user

    When User opens the users page
    Then The user browser lists Aaron Archer, Beth Baker, Carl Cooper, User_1
    And The user Aaron Archer is open

  Scenario: A row shows the email and the account status

    When User opens the users page
    Then The user row Beth Baker shows the email beth@example.com
    And The user row Beth Baker shows the status Invited

  Scenario: Searching by name narrows the list

    When User opens the users page
    And User types "name ~ Beth" in the user search bar and presses Enter
    Then The user browser lists Beth Baker

  Scenario: Clicking a row opens that user

    When User opens the users page
    And User opens the user Carl Cooper
    Then The user Carl Cooper is open
    And The user browser lists Aaron Archer, Beth Baker, Carl Cooper, User_1

  Scenario: The browser loads when the users page is reached from the management page

    When User opens the users management page and then the users page
    Then The user browser lists Aaron Archer, Beth Baker, Carl Cooper, User_1
    And The user Aaron Archer is open
