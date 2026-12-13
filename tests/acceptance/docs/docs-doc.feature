@setupApplicationTest
Feature: Docs | Read-only doc page

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: A doc shows its title, byline, tags, lock and content

    Given A locked doc "Release plan" with the content "<p>Ship it on Friday.</p>" and the tag "planning"
    When User opens that doc
    Then The doc page shows the title "Release plan"
    And The doc page shows the content "Ship it on Friday."
    And The doc page shows the tag "planning"
    And The doc page shows the lock as locked
    And The doc is highlighted in the list

  Scenario: Script in the content is not rendered

    Given A doc "Unsafe" with the content "<p>Hello</p><script>window.docsHacked = true</script>" and no tags
    When User opens that doc
    Then The doc page shows the content "Hello"
    And The doc page has no script in the body

  Scenario: A doc without content says so

    Given A doc "Empty doc" without content
    When User opens that doc
    Then The doc page says it has no content yet

  Scenario: A doc that does not exist

    When User opens the doc "9999"
    Then The doc page says the doc was not found with a link back to Docs

  Scenario: A failed load shows an error with Retry

    Given A doc "Flaky doc" with the content "<p>Back again.</p>" and no tags
    And The doc request fails
    When User opens that doc
    Then The doc page shows the error
    When The doc request succeeds again
    And User retries loading the doc
    Then The doc page shows the content "Back again."

  Scenario: The doc page shows a skeleton while loading

    Given A doc "Slow doc" with the content "<p>Finally.</p>" and no tags
    And The doc request is held
    When User opens that doc without waiting
    Then The doc page shows the skeleton
    When The doc request is released
    Then The doc page shows the content "Finally."

  Scenario: A long doc scrolls in its own pane

    Given A long doc "Long doc"
    When User opens that doc
    Then The doc scrolls to its last line in the paper pane

  Scenario: A diagram in a doc shown without collab is drawn, also in its version preview

    Given A doc "Flow doc" with a diagram
    And The doc has a version with a diagram
    When User opens that doc
    Then The doc body draws the diagram
    When User opens that doc with that version selected
    Then The version body draws the diagram

  Scenario: Clicking another doc in the list switches the doc without reloading the page

    Given A doc "First doc" with the content "<p>One.</p>" and no tags
    And A second doc "Second doc" with the content "<p>Two.</p>" and no tags
    When User opens the doc titled "First doc"
    And User clicks the doc "Second doc" in the list
    Then The doc page shows the content "Two."
    When User remembers the docs list element
    And User clicks the doc "First doc" in the list
    Then The doc page shows the content "One."
    And The docs list is the same element as before

  Scenario: A link to another doc in the content opens that doc without reloading the page

    Given A doc "Second doc" with the content "<p>Two.</p>" and no tags
    And A doc "First doc" linking to the doc "Second doc"
    When User opens the doc titled "First doc"
    And User remembers the docs list element
    And User clicks the link in the doc body
    Then The doc page shows the content "Two."
    And The docs list is the same element as before

  Scenario: A doc has one head with its title above the toolbar, and its expand works

    Given A doc "Bulk API decisions" with the content "<p>Decided.</p>" and no tags
    When User opens that doc
    Then The doc pane's head shows "Bulk API decisions"
    And The paper has no head of its own and one expand
    When User expands the doc pane
    Then The doc pane is expanded
    When User restores the doc pane
    Then The doc pane is not expanded
