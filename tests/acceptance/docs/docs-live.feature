@setupApplicationTest
@setupHermesFake
Feature: Docs | Live updates

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: A doc created by someone else appears in the list

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And Another user creates the doc "Fresh page"
    Then The Pages list has a doc "Fresh page"

  Scenario: A rename by someone else changes the open doc and the list

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And Another user renames the open doc to "Launch plan"
    Then The doc page shows the title "Launch plan"
    And The doc pane's head shows "Launch plan"
    And The Pages list has a doc "Launch plan"
    And The Pages list has no doc "Release plan"

  Scenario: A delete by someone else shows the message

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And Another user deletes the open doc
    Then The doc page says the doc was deleted with a link back to Docs
    And The Pages list has no doc "Release plan"

  Scenario: Nothing breaks when no events arrive

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    Then The doc page shows the title "Release plan"
    And The Pages list has a doc "Release plan"
