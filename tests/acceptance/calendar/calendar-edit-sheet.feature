@setupApplicationTest
Feature: Calendar | an issue opens in the edit sheet

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And The calendar has the issue "Plan the launch" on 2026-12-02 to 2026-12-03

  Scenario: Saving the sheet moves the event to its new dates

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User clicks the calendar issue "Plan the launch"
    Then The calendar edit sheet is open
    When User shifts the calendar edit sheet by 7
    And User saves the calendar edit sheet
    Then The calendar edit sheet is closed
    And The calendar issue "Plan the launch" is on 2026-12-09

  Scenario: Cancel leaves the event where it was

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User clicks the calendar issue "Plan the launch"
    And User shifts the calendar edit sheet by 7
    And User cancels the calendar edit sheet
    Then The calendar edit sheet is closed
    And The calendar issue "Plan the launch" is on 2026-12-02
