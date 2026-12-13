@setupApplicationTest
Feature: Calendar | add an issue on a day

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

  Scenario: Add an issue from a day of the month

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User clicks the add button of the calendar day 2026-12-10
    And User enters Ship the notes in subject
    And User selects option 3 of issue type
    And User clicks on save button
    Then The calendar issue "Ship the notes" starts and ends on 2026-12-10
    And The calendar issue "Ship the notes" is on 2026-12-10

  Scenario: Add an issue from a date of the agenda

    Given The calendar has the issue "Existing work" on 2026-12-15 to 2026-12-15
    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And The calendar switches to the phone layout
    And User clicks the add button of the calendar day 2026-12-15
    And User enters Plan the review in subject
    And User selects option 3 of issue type
    And User clicks on save button
    Then The calendar issue "Plan the review" starts and ends on 2026-12-15
    And The agenda lists the issue "Plan the review"
