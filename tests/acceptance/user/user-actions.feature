@setupApplicationTest
@widescreen
Feature: User | bulk and row actions in the split view

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The users in the browser are
    ------------------------------------------------------------
    | name           | email              | accountStatus |
    | Aaron Archer   | aaron@example.com  | active        |
    | Beth Baker     | beth@example.com   | invited       |
    | Carl Cooper    | carl@example.com   | active        |
    ------------------------------------------------------------

  Scenario: Deactivating the ticked users

    When User opens the users page
    And User ticks the users Aaron Archer, Carl Cooper
    And User switches the ticked users to inactive
    Then The user Aaron Archer is inactive
    And The user Carl Cooper is inactive

  Scenario: Deleting the ticked users

    When User opens the users page
    And User ticks the users Aaron Archer, Carl Cooper
    And User deletes the ticked users
    Then The user browser lists Beth Baker, User_1
    And The user Beth Baker is open

  Scenario: Switching the open user's status in the detail pane

    When User opens the users page
    And User switches the open user to inactive
    Then The user Aaron Archer is inactive

  Scenario: Deleting the open user from the detail pane opens the next user

    When User opens the users page
    And User deletes the open user
    Then The user browser lists Beth Baker, Carl Cooper, User_1
    And The user Beth Baker is open

  Scenario: The new user button opens the create form in the detail pane

    When User opens the users page
    And User clicks on the new user button
    Then User should be in app/user/create page
    And The create form is in the detail pane
    And The user browser lists Aaron Archer, Beth Baker, Carl Cooper, User_1

  Scenario: The old users pages open the browser

    When User opens the old users page /app/settings/users
    Then The users browser is shown
    When User opens the old users page /app/user/management
    Then The users browser is shown
