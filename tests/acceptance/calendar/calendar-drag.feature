@setupApplicationTest
Feature: Calendar | drag an issue to another day

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And The calendar has the issue "Plan the launch" on 2026-12-02 to 2026-12-03

  Scenario: Dropping an issue on another day shifts both dates and saves them

    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User drags the calendar issue "Plan the launch" to 2026-12-09
    Then The calendar issue "Plan the launch" is on 2026-12-09
    And The calendar issue "Plan the launch" spans 2 days
    And The issue "Plan the launch" is saved from 2026-12-09 to 2026-12-10
    And The calendar shows a "ok" toast

  Scenario: A failed save puts the issue back on its dates

    Given Gaia refuses to save issues
    When User navigates to app/project/project_1/calendar?date=2026-12-02&view=month
    And User drags the calendar issue "Plan the launch" to 2026-12-09
    Then The calendar issue "Plan the launch" is on 2026-12-02
    And The calendar issue "Plan the launch" spans 2 days
    And The issue "Plan the launch" is saved from 2026-12-02 to 2026-12-03
    And The calendar shows a "err" toast
