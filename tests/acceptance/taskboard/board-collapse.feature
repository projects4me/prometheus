@setupApplicationTest
Feature: Board collapse functionality | Taskboard

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And Project has following details
    ------------------------------------------------------------------------------
    | milestones(milestone) | issuestatuses(issuestatus) | issuetypes(issuetype) |
    | 1                     | 7                          | 4                     |
    ------------------------------------------------------------------------------
    And Each milestone has 5 issues and there status are
    ------------------------------------------------------------------------
    | new | in_progress | in_review | done | feedback | pending | deferred |
    | 1   | 1           | 1         | 2    |  0       | 0       | 0        |
    ------------------------------------------------------------------------
    And backlog has 2 issues
    ------------------------------------------------------------------------
    | new | in_progress | in_review | done | feedback | pending | deferred |
    | 1   | 0           | 0         | 0    |  1       | 0       | 0        |
    ------------------------------------------------------------------------  
    And There is custom callback for board issues
    When User navigates to app/project/project_1/board

  Scenario: The quick view is closed until a card is opened

    Then User should not see the board quick view
    And User should see the task board content

  Scenario: Opening a card shows the quick view over the board, which stays in place

    Given User clicks on first issue on the board to open details
    Then User should see the board quick view
    And User should see the task board content

  Scenario: A status lane collapses and expands

    When User toggles the new lane
    Then The new lane should be collapsed
    And The new lane should be remembered as collapsed
    When User toggles the new lane
    Then The new lane should be expanded

  Scenario: The board keeps its height when every lane is collapsed

    When User collapses every lane
    Then The board area should keep its minimum height
