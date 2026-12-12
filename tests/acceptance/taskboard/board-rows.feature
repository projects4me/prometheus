@setupApplicationTest
Feature: Pick how the task board is grouped into rows | Taskboard

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And The remembered board rows are cleared
    And Project has following details
    ------------------------------------------------------------------------------
    | milestones(milestone) | issuestatuses(issuestatus) | issuetypes(issuetype) |
    | 1                     | 7                          | 4                     |
    ------------------------------------------------------------------------------

  Scenario: Picking Assignee groups the board, puts it in the URL and survives a reload
    When User navigates to app/project/project_1/board
    And User picks "assignee" in the Rows picker
    Then The board has rows by "assignee"
    And The board URL has rows "assignee"
    When User reloads the board
    Then The board has rows by "assignee"

  Scenario: Without the param the last choice of the project is used
    When User navigates to app/project/project_1/board
    And User picks "type" in the Rows picker
    Then The remembered rows of the project are "type"
    When User opens the board without the rows param
    Then The board has rows by "type"

  Scenario: The URL decides the rows
    When User opens the board with rows "priority"
    Then The board has rows by "priority"

  Scenario: An unknown rows value shows no rows
    When User opens the board with rows "bogus"
    Then The board has no rows
