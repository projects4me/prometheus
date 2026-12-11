@setupApplicationTest
@widescreen
Feature: Conversation | thread actions

  Scenario: Delete a thread from the thread actions menu

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 selects Project 1
    And Project has following details
    -----------------------------------
    | conversations(conversationroom) |
    | 1                               |
    -----------------------------------
    When User opens the threads of the project
    And User clicks on delete in the thread actions
    And User clicks on save button
    Then The thread is no longer open

  Scenario: Thread actions menu offers Copy link

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 selects Project 1
    And Project has following details
    -----------------------------------
    | conversations(conversationroom) |
    | 1                               |
    -----------------------------------
    When User opens the threads of the project
    And User opens the thread actions
    Then User sees Copy link in the thread actions
