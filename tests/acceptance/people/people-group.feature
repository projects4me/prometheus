@setupApplicationTest
@widescreen
Feature: Threads | new group

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And The project members are User_1, User_2, User_3

  Scenario: The group needs a name and two members

    When User opens the people threads of the project
    And User opens the New group dialog
    Then The Create group button is inactive
    When User names the group Design team
    And User adds the group member User_2
    Then The Create group button is inactive
    When User adds the group member User_3
    Then The Create group button is active

  Scenario: Creating a group opens it

    When User opens the people threads of the project
    And User opens the New group dialog
    And User names the group Design team
    And User adds the group member User_2
    And User adds the group member User_3
    And User creates the group
    Then The group Design team is open
    And The group Design team has 2 members saved

  Scenario: A member that fails to save keeps the group and offers Retry

    Given Adding the member User_3 to a group fails
    When User opens the people threads of the project
    And User opens the New group dialog
    And User names the group Design team
    And User adds the group member User_2
    And User adds the group member User_3
    And User creates the group
    Then The New group dialog shows the error and Retry
    Given Adding members to a group works again
    When User creates the group
    Then The group Design team is open
    And The group Design team has 2 members saved
