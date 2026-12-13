@setupApplicationTest
Feature: Docs | AI usage

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: The project view shows the tiles and the totals by page

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens the AI usage of the project for December
    Then The AI usage tile "acceptance" shows "64%" and "7 of 11 decided suggestions"
    And The AI usage tile "edited" shows "1" and "14% of accepted"
    And The AI usage tile "rejected" shows "3"
    And The AI usage tile "expired" shows "1"
    And The AI usage tile "optouts" shows "1" and "1 paused now"
    And The AI usage table lists "Release plan, Onboarding, Total"

  Scenario: The filter controls and their labels line up

    Given A doc "Release plan" without content
    When User opens the AI usage of the project for December
    Then The AI usage filters line up

  Scenario: Switching to Unprompted changes the numbers

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens the AI usage of the project for December
    And User switches the AI usage to "proactive"
    Then The AI usage tile "acceptance" shows "25%" and "1 of 4 decided suggestions"
    And The AI usage tile "rejected" shows "2"
    And The AI usage table lists "Release plan, Total"

  Scenario: Opening from the Page settings shows that doc by day

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens that doc
    And User opens the Page settings
    And User opens the AI usage of this page
    Then The Page settings are closed
    And The AI usage shows the page chip "Release plan"
    And The AI usage table lists "2026-12-02, 2026-12-01" after the user sets the range to December

  Scenario: Removing the chip returns to the project view

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens the AI usage of that doc for December
    Then The AI usage shows the page chip "Release plan"
    When User removes the page chip of the AI usage
    Then The AI usage shows no page chip
    And The AI usage table lists "Release plan, Onboarding, Total"

  Scenario: The Docs pages pane opens the AI usage

    Given A doc "Release plan" without content
    When User opens the docs of the project
    And User opens the AI usage from the Docs pages pane
    Then The AI usage page is shown

  Scenario: An empty range shows the empty state

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens the AI usage of the project from "2025-01-01" to "2025-01-31"
    Then The AI usage shows the empty state

  Scenario: A failed request shows Retry and Retry loads

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    And The AI usage request fails
    When User opens the AI usage of the project for December
    Then The AI usage shows the error
    Given The AI usage request succeeds again
    And User retries the AI usage
    Then The AI usage tile "rejected" shows "3"

  Scenario: A From after To shows a message

    Given A doc "Release plan" without content
    When User opens the AI usage of the project from "2026-12-20" to "2026-12-01"
    Then The AI usage says that From must not be after To

  Scenario: A reload keeps the filters

    Given A doc "Release plan" without content
    And AI usage was recorded for that doc and for a doc "Onboarding"
    When User opens the AI usage of the project for December
    And User switches the AI usage to "proactive"
    And User reloads the AI usage
    Then The AI usage tile "acceptance" shows "25%" and "1 of 4 decided suggestions"
