@setupApplicationTest
@widescreen
Feature: Threads | people details pane

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And The project members are User_1, User_2, User_3, User_4
    And The group Design team has the members User_1, User_2

  Scenario: A group shows its members and who started it

    When User opens the people thread Design team
    Then The details pane lists the members User_1, User_2
    And The details pane marks User_1 as the one who started it

  Scenario: A direct thread shows no member list

    Given The people threads of the project are
    ---------------------------------------------------------------
    | roomType | name   | dateModified        |
    | direct   | User_2 | 2026-10-30 10:00:00 |
    ---------------------------------------------------------------
    When User opens the people thread User_2
    Then The details pane shows no member list
    And The details pane shows the linked issue box and the tags box

  Scenario: Adding people adds a converser each

    When User opens the people thread Design team
    And User adds the people User_3, User_4 to the group
    Then The details pane lists the members User_1, User_2, User_3, User_4
    And The group Design team has 4 members saved

  Scenario: A failed add shows the error and adds no one

    Given Adding the member User_4 to a group fails
    When User opens the people thread Design team
    And User adds the people User_3, User_4 to the group
    Then The add people dialog shows an error
    And The group Design team has 2 members saved

  Scenario: Any member renames the group

    When User opens the people thread Design team
    And User renames the group to Product team
    Then The people thread head shows Product team

  Scenario: Leaving a group removes your row and goes back to the list

    When User opens the people thread Design team
    And User leaves the group
    Then The people list is shown
    And The group Design team has 1 members saved

  Scenario: Linking an issue

    Given The project has the issue Fix login
    When User opens the people thread Design team
    And User links the issue Fix login
    Then The linked issue of the group Design team is Fix login

  Scenario: Clearing a linked issue

    Given The project has the issue Fix login
    And The group Design team is linked to the issue Fix login
    When User opens the people thread Design team
    And User clears the linked issue
    Then The group Design team has no linked issue
