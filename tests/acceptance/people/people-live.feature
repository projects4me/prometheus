@setupApplicationTest
@setupHermesFake
@widescreen
Feature: Threads | people live updates

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: A new group appears at the top of the list

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And Gaia creates the people group Launch crew and sends chatroom.created
    Then The people list rows are Launch crew, User_2

  Scenario: A thread of another project is ignored

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And Gaia sends chatroom.created for a group of another project
    And A message arrives in a thread of another project
    Then The people list rows are User_2

  Scenario: A new message moves its thread to the top

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And A message Ping arrives in the people thread User_2
    Then The people list rows are User_2, Design team

  Scenario: A renamed group shows its new name

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And Gaia renames the people group Design team to Product team and sends chatroom.updated
    Then The people list rows are Product team

  Scenario: The open thread receives a message once

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | direct   | User_2      | 2026-10-30 10:00:00 |
    -----------------------------------------------------------------------
    And The people thread User_2 has the messages Hello there
    When User opens the people thread User_2
    And A message Ping arrives in the people thread User_2
    Then The people thread messages are Hello there, Ping

  Scenario: A thread created during a search shows after the search is cleared

    Given The people threads of the project are
    -----------------------------------------------------------------------
    | roomType | name        | dateModified        |
    | group    | Design team | 2026-10-31 10:00:00 |
    -----------------------------------------------------------------------
    When User opens the people threads of the project
    And User searches the people for design
    And Gaia creates the people group Launch crew and sends chatroom.created
    And User empties the people search box
    Then The people list rows are Launch crew, Design team
