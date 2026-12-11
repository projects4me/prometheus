@setupApplicationTest
@widescreen
Feature: Conversation | thread up / down votes

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 selects Project 1
    And Project has following details
    -----------------------------------
    | conversations(conversationroom) |
    | 1                               |
    -----------------------------------

  Scenario: User votes up, switches to down and removes the vote

    When User opens the threads of the project
    And User clicks the thread "up" vote
    Then the thread shows the "up" vote pressed with a count of 1
    When User clicks the thread "down" vote
    Then the thread shows the "down" vote pressed with a count of -1
    When User clicks the thread "down" vote
    Then the thread shows no vote pressed with a count of 0

  Scenario: A refused vote is rolled back

    When User opens the threads of the project
    And Gaia refuses thread votes
    And User clicks the thread "up" vote
    Then the thread shows no vote pressed with a count of 0
