@setupApplicationTest
@widescreen
Feature: Threads | people search

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: Searching finds a person to start a thread with

    Given The project members are User_1, User_2
    When User opens the people threads of the project
    And User searches the people for User_2
    Then The people search shows the people User_2
    And The people search shows no threads
    When User picks the people search result User_2
    Then The people pane says it is the start of the thread with User_2

  Scenario: A person with a thread is found under your threads, not as someone to start with

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    And The project members are User_1, User_2
    When User opens the people threads of the project
    And User searches the people for User_2
    Then The people search shows the threads User_2
    And The people search shows no people
    When User picks the people search result User_2
    Then The people thread head shows User_2

  Scenario: A group is found by its name

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And User searches the people for design
    Then The people search shows the threads Design team

  Scenario: The keyboard moves through the results and opens one

    Given The project members are User_1, User_2, User_3
    When User opens the people threads of the project
    And User searches the people for User_
    Then The highlighted people search result is User_2
    When User presses ArrowDown in the people search
    Then The highlighted people search result is User_3
    When User presses ArrowUp in the people search
    And User presses ArrowDown in the people search
    And User presses Enter in the people search
    Then The people pane says it is the start of the thread with User_3

  Scenario: No match offers to clear the search, and clearing restores the list

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And User searches the people for zzzz
    Then The people search says no one matches
    When User clears the people search
    Then The people list rows are Design team

  Scenario: A thread started from the search is first in the list once the search is cleared

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    And The project members are User_1, User_2
    When User opens the people threads of the project
    And User searches the people for User_2
    And User picks the people search result User_2
    And User sends the people message First hello
    And User empties the people search box
    Then The people list rows are User_2, Design team
