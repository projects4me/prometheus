@setupApplicationTest
Feature: Calendar | the page with its toolbar, search and views

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1

  Scenario: The arrows move the period and the date stays in the url

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    Then The calendar title is "December 2026"
    When User clicks the calendar next button
    Then The calendar title is "January 2027"
    And The calendar url has "date=2027-01-02"
    When User clicks the calendar previous button
    Then The calendar title is "December 2026"

  Scenario: Switching the view keeps the date and shows the week grid

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    And User picks the calendar view week
    Then The calendar view week is selected
    And The calendar url has "view=week"
    And The calendar url has "date=2026-12-02"
    And The calendar shows the week grid

  Scenario: Running a search keeps it in the url and ANDs it into the range query

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    And User types "subject ~ task" in the calendar search bar and presses Enter
    Then The calendar url has "query="
    And The calendar issues were requested with "Issue.subject" and the range

  Scenario: A period with nothing scheduled shows the empty note

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    Then The calendar shows the empty note
