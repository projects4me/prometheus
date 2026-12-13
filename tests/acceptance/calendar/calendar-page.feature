@setupApplicationTest
Feature: Calendar | the page with its toolbar, search and views

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1

  Scenario: The arrows move the period and the date stays in the url

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    Then The calendar title is "December 2026"
    When User clicks the calendar next button
    Then The calendar title is "January 2027"
    And The calendar url has "date=2027-01-02"
    When User clicks the calendar previous button
    Then The calendar title is "December 2026"

  Scenario: With no view in the url the calendar opens on the week

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    Then The calendar view week is selected
    And The calendar shows the week grid

  Scenario: Switching the view keeps the date and shows the week grid

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User picks the calendar view week
    Then The calendar view week is selected
    And The calendar url does not have "view="
    And The calendar url has "date=2026-12-02"
    And The calendar shows the week grid

  Scenario: Switching back to the month writes the view to the url

    When User navigates to app/project/project_1/calendar?date=2026-12-02
    And User picks the calendar view month
    Then The calendar view month is selected
    And The calendar url has "view=month"

  Scenario: Running a search keeps it in the url and ANDs it into the range query

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User types "subject ~ task" in the calendar search bar and presses Enter
    Then The calendar url has "query="
    And The calendar issues were requested with "Issue.subject" and the range

  Scenario: A period with nothing scheduled shows the empty note

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    Then The calendar shows the empty note

  Scenario: A day's panel opens the issues of that day in the issue list, and Clear removes the filter

    Given The calendar has the issue "Day one" on 2026-12-02 to 2026-12-03
    And The calendar has the issue "Day two" on 2026-12-01 to 2026-12-02
    And The calendar has the issue "Other day" on 2026-12-10 to 2026-12-11
    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User opens the panel of the calendar day 2026-12-02
    Then The day panel link reads "Open all 2 in Issues"
    When User follows the day panel link to the issue list
    Then The issue list shows 2 issues
    And The issue list search shows the day filter
    When User clears the issue list search
    Then The issue list search is empty

  Scenario: The day panel is kept in the url, steps to the next day and closes

    Given The calendar has the issue "Day one" on 2026-12-02 to 2026-12-03
    When User navigates to app/project/project_1/calendar?date=2026-12-02&day=2026-12-02&view=month
    Then The calendar day panel is open on 2026-12-02
    When User steps the calendar day panel to the next day
    Then The calendar day panel is open on 2026-12-03
    And The calendar url has "day=2026-12-03"
    When User closes the calendar day panel
    Then The calendar day panel is closed
    And The calendar url does not have "day="

  Scenario: The day panel and the quick view opened from it start below the app header

    Given The calendar has the issue "Day one" on 2026-12-02 to 2026-12-03
    And The calendar has the issue "Day two" on 2026-12-01 to 2026-12-02
    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User opens the panel of the calendar day 2026-12-02
    Then The "day-panel-close" button is clickable below the app header
    When User opens the first issue of the calendar day panel
    Then The "issue-quick-view-back" button is clickable below the app header
    And The "issue-quick-view-close" button is clickable below the app header
