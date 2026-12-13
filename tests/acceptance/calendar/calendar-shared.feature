@setupApplicationTest
Feature: Calendar | other projects of the workspace as shared calendars

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And The workspace of Project 1 has the project "Gaia" with code "AGAIA"
    And The workspace of Project 1 has the project "Hermes" with code "AH"
    And User_4 is logged in
    And User_4 selects Project 1
    And The project "AGAIA" has the issue "Gaia sync" on 2026-12-02 to 2026-12-03
    And The project "AH" has the issue "Hermes relay" on 2026-12-04 to 2026-12-04

  Scenario: Ticking a project shows its issues faint, the tick survives a reload and unticking drops them

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    Then No calendar issues were requested for "AGAIA"
    And No calendar issues were requested for "AH"
    And The calendar does not show "Gaia sync"
    When User ticks the shared calendar "AGAIA"
    Then The calendar url has "also=AGAIA"
    And The calendar shows the shared issue "Gaia sync"
    And The calendar does not show "Hermes relay"
    And No calendar issues were requested for "AH"
    When User reloads the calendar
    Then The calendar shows the shared issue "Gaia sync"
    When User unticks the shared calendar "AGAIA"
    Then The calendar does not show "Gaia sync"

  Scenario: A shared issue opens its own issue page

    When User navigates to app/project/project_1/calendar?also=AGAIA&date=2026-12-02&view=month
    And User clicks the shared calendar issue "Gaia sync"
    Then The url is the issue page of project "AGAIA"

  Scenario: A project the user can't read shows an error in the list only

    When User navigates to app/project/project_1/calendar?also=AGAIA%2CSECRET&date=2026-12-02&view=month
    Then The shared calendar "SECRET" shows an error
    And The calendar shows the shared issue "Gaia sync"
    And The calendar is still shown
