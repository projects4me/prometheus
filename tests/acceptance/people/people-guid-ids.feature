@setupApplicationTest
@widescreen
Feature: Threads | people routes accept Gaia's GUID ids

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: Picking a person with a GUID id from the search opens the draft, and sending opens the thread

    Given The project has the member User_9 with a GUID id
    When User opens the people threads of the project
    And User searches the people for User_9
    And User picks the people search result User_9
    Then The people pane says it is the start of the thread with User_9
    And The people pane stays on the draft with User_9
    When User sends the people message First hello
    Then The people thread head shows User_9
    And The people thread messages are First hello

  Scenario: An existing thread with a GUID id opens from the list

    Given The project has the member User_9 with a GUID id
    And A direct people thread with User_9 has a GUID id
    And The people thread User_9 has the messages Hello there
    When User opens the people threads of the project
    And User searches the people for User_9
    And User picks the people search result User_9
    Then The people thread head shows User_9
    And The people thread messages are Hello there

  Scenario: The draft URL of a person with a GUID id opens the draft

    Given The project has the member User_9 with a GUID id
    When User opens the people draft for User_9
    Then The people pane says it is the start of the thread with User_9
    And The people pane stays on the draft with User_9

  Scenario: The thread URL with a GUID id opens the thread

    Given The project has the member User_9 with a GUID id
    And A direct people thread with User_9 has a GUID id
    And The people thread User_9 has the messages Hello there
    When User opens the people thread User_9
    Then The people thread head shows User_9
    And The people thread messages are Hello there
