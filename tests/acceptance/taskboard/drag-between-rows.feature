@setupApplicationTest
Feature: drag a card between task board rows

  Background:

    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And Project has following details
    ------------------------------------------------------
    | milestones(milestone) | issuestatuses(issuestatus) |
    | 1                     | 7                          |
    ------------------------------------------------------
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
    And The new issue is assigned to User_1 and the other issues to User_2
    And The board shows rows by assignee

  Scenario: Dragging a card to another assignee's row and status saves both in one request

    When User navigates to app/project/project_1/board
    And User drags the new issue from the User_1 row to the in_progress cell of the User_2 row
    Then One request saved the new issue with assignee User_2 and status in_progress
    And The new issue is in the in_progress cell of the User_2 row
    When User reloads the board
    Then The new issue is in the in_progress cell of the User_2 row

  Scenario: A failed save puts the card back with an error toast

    Given Saving an issue fails
    When User navigates to app/project/project_1/board
    And User drags the new issue from the User_1 row to the in_progress cell of the User_2 row
    Then The new issue is in the new cell of the User_1 row
    And An error toast is shown
