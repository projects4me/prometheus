@setupApplicationTest
@widescreen
Feature: Threads | people thread pane

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: A direct thread shows the person and its messages oldest first

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    -----------------------------------------------------------------------
    And The people thread User_2 has the messages Hello there, How are you
    When User opens the people thread User_2
    Then The people thread head shows User_2
    And The people thread messages are Hello there, How are you
    When User sends the people message See you soon
    Then The people thread messages are Hello there, How are you, See you soon

  Scenario: A group thread shows its name and members

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people thread Design team
    Then The people thread head shows Design team

  Scenario: The draft for a new person saves nothing until the first message

    When User opens the people draft for User_2
    Then The people pane says it is the start of the thread with User_2
    And The people list shows User_2 as the new thread
    And No people thread is saved
    When User sends the people message First hello
    Then The people thread head shows User_2
    And The people thread messages are First hello
    And 1 people thread is saved

  Scenario: A thread that already exists receives the first message of the draft

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    -----------------------------------------------------------------------
    And The people thread User_2 has the messages Earlier message
    And The people thread User_2 has Gaia's direct key
    When User opens the people draft for User_2
    And User sends the people message Second hello
    Then The people thread messages are Earlier message, Second hello
    And 1 people thread is saved
