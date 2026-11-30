@setupApplicationTest
#UNCOMMON steps: tests/acceptance/steps/issue/issue-list-toolbar-steps.js
Feature: Issue | issue list toolbar

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 selects Project 1
    And Project has following details
    ---------
    | issue |
    | 3     |
    ---------
    When User navigates to app/project/project_1/issue

  Scenario: The selection bar offers the bulk actions

    When User clicks on the "select all issues" button
    Then the selection bar offers Move, Priority, Milestone and Delete

  Scenario: Deleting selected issues from the selection bar

    When User clicks on the "select all issues" button
    And User clicks on the "delete issues" button
    And User confirms the delete action
    Then the issues list should be empty
