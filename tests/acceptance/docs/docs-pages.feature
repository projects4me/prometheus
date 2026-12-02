@setupApplicationTest
Feature: Docs | Pages list

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: The list shows the docs, last modified first

    Given The docs of the project are
    ---------------------------------------------
    | title         | dateModified        |
    | Older doc     | 2026-10-01 10:00:00 |
    | Newest doc    | 2026-10-20 10:00:00 |
    | Middle doc    | 2026-10-10 10:00:00 |
    ---------------------------------------------
    When User opens the docs of the project
    Then The docs are listed in the order "Newest doc, Middle doc, Older doc"
    And The Pages pane counts 3 docs
    And The Docs index asks the user to pick a doc

  Scenario: Searching filters the list by title

    Given The docs of the project are
    ---------------------------------------------
    | title         | dateModified        |
    | Release plan  | 2026-10-01 10:00:00 |
    | Onboarding    | 2026-10-20 10:00:00 |
    ---------------------------------------------
    When User opens the docs of the project
    And User searches the docs for "release"
    Then The docs are listed in the order "Release plan"
    When User searches the docs for "nothing like this"
    Then The Pages list says it has no matching docs

  Scenario: A project without docs shows the welcome state

    When User opens the docs of the project
    Then The Pages list says it has no docs yet
    And The Docs index shows the welcome state

  Scenario: The list shows skeleton rows while loading

    Given The docs list is held while loading
    When User opens the docs of the project without waiting
    Then The Pages list shows skeleton rows
    When The docs list finishes loading
    Then The Pages list says it has no docs yet

  Scenario: A failed load shows an error with Retry

    Given The docs list fails to load
    When User opens the docs of the project
    Then The Pages list shows the error
    When The docs list loads again
    And User retries loading the docs
    Then The Pages list says it has no docs yet

  Scenario: The sidebar item opens Docs

    Given The docs of the project are
    ---------------------------------------------
    | title         | dateModified        |
    | Release plan  | 2026-10-01 10:00:00 |
    ---------------------------------------------
    When User opens the project overview
    And User clicks the Docs entry of the sidebar
    Then The Docs area is open
    And The docs are listed in the order "Release plan"
