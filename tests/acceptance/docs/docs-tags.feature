@setupApplicationTest
Feature: Docs | Edit the tags of a doc

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: Add an existing tag

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The project has the tag "planning"
    When User opens that doc
    And User adds the tag "planning" to the doc
    Then The doc page shows the tag "planning"
    And The docs project has 1 tag named "planning"

  Scenario: Add a new tag

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User adds the tag "backend" to the doc
    Then The doc page shows the tag "backend"
    And The docs project has 1 tag named "backend"

  Scenario: Remove a tag

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and the tag "planning"
    When User opens that doc
    And User removes the tag "planning" from the doc
    Then The doc page shows no tag "planning"
    And The docs project has 1 tag named "planning"

  Scenario: No add button without the tagged permissions

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User_1 has tagged.create permission set to 0
    And User_1 has tagged.delete permission set to 0
    When User opens that doc
    Then The doc page has no add tags button
