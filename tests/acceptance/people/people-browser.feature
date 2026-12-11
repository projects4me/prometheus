@setupApplicationTest
@widescreen
Feature: Threads | people list

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: The people page lists direct and group threads and the pane asks to find someone

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    Then The people list rows are Design team, User_2
    And The people thread Design team is group
    And The people thread User_2 is direct
    And The people pane asks to find someone to talk to
    And The New group button is inactive

  Scenario: The people list shows its empty state

    When User opens the people threads of the project
    Then The people list is empty

  Scenario: The switcher moves between the Project and People views

    When User opens the people threads of the project
    Then The thread view switch shows People as selected
    When User switches the thread view to Project
    Then The thread view switch shows Project as selected
    When User switches the thread view to People
    Then The thread view switch shows People as selected
